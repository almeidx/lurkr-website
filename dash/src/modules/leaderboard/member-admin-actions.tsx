import { Button, Input, Label, Modal, Spinner, TextField, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { parse, safeParse } from "valibot";
import { Confirmation } from "@/components/confirmation.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { Text } from "@/components/form/text.tsx";
import type { ActionResult } from "@/lib/action-result.ts";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import type { Level } from "@/modules/leaderboard/api-types.ts";
import { invalidateLeaderboards, resetUserLevel, updateUserXp } from "@/modules/leaderboard/api.ts";
import {
	initialMemberAdminState,
	type MemberAdminEvent,
	memberAdminReducer,
} from "@/modules/leaderboard/member-admin-state.ts";
import {
	MAX_PROGRESS,
	memberEditSchema,
	memberEditValues,
	xpForMemberEdit,
} from "@/modules/leaderboard/member-edit.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** What a manager of the server can do to a member of its leaderboard: edit their level, or reset it. */
export function MemberAdminActions({ guildId, member, xpCurve }: MemberAdminActionsProps) {
	const queryClient = useQueryClient();
	const [state, setState] = useState(initialMemberAdminState);
	// The state as of the last event, which `state` only is once React has rendered it: a second press can come first
	const stateRef = useRef(initialMemberAdminState);
	const isSaving = state.status === "saving";
	const isResetting = state.status === "resetting";
	const triggerRef = useRef<HTMLButtonElement>(null);

	/** Returns whether `event` applied: a request is only sent for one that did, so there is never a second to answer. */
	function dispatch(event: MemberAdminEvent) {
		const next = memberAdminReducer(stateRef.current, event);
		const applied = next !== stateRef.current;

		stateRef.current = next;
		setState(next);

		return applied;
	}

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		dispatch({ type: "open" });
	}

	async function handleSave(xp: number) {
		// The dialog still takes Enter and presses while it fades out
		if (!dispatch({ type: "save" })) {
			return;
		}

		const result = await saved("edit level", updateUserXp({ data: { guildId, userId: member.userId, xp } }));

		if (!result) {
			dispatch({ type: "saveFailed" });
			return;
		}

		toast.success(
			`${member.user.username} now has ${result.level.xp.toLocaleString("en")} XP, at level ${result.level.level.toLocaleString("en")}`,
		);
		// Closed before the leaderboard loads again, which would move the inputs to the saved level under the manager
		dispatch({ type: "saved" });
		await invalidateLeaderboards(queryClient);
	}

	async function handleResetLevelConfirm() {
		if (!dispatch({ type: "reset" })) {
			return;
		}

		const result = await saved("reset level", resetUserLevel({ data: { guildId, userId: member.userId } }));

		if (result) {
			await invalidateLeaderboards(queryClient);
			toast.success(`Reset ${member.user.username}'s level`);
		}

		dispatch({ type: "resetSettled" });
	}

	return (
		<>
			<Button isDisabled={isResetting} onPress={handleOpen} ref={triggerRef} size="sm" variant="secondary">
				Edit level
			</Button>

			<Modal.Backdrop
				isDismissable={!isSaving}
				isKeyboardDismissDisabled={isSaving}
				isOpen={state.status === "editing" || isSaving}
				onOpenChange={(open) => !open && dispatch({ type: "close" })}
				variant="blur"
			>
				<Modal.Container placement="top">
					<Modal.Dialog className="sm:max-w-md">
						<Modal.CloseTrigger isDisabled={isSaving} />
						<Modal.Header>
							<Modal.Heading className="wrap-anywhere">Edit {member.user.username}'s level</Modal.Heading>
						</Modal.Header>

						{/* The form lives while the dialog is open: opening it again starts from where the member is */}
						<EditMemberForm isSaving={isSaving} member={member} onSave={handleSave} xpCurve={xpCurve} />
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>

			<Confirmation
				buttonText="Reset level"
				isPending={isResetting}
				onConfirm={handleResetLevelConfirm}
				size="sm"
				variant="danger"
			>
				Are you sure you want to reset {member.user.username}'s level?
			</Confirmation>
		</>
	);
}

/** What `action` saved, or `null` after a toast that says it failed to `what`. */
async function saved<Data extends object>(what: string, action: Promise<ActionResult<Data>>) {
	try {
		const result = await action;

		if (result.ok) {
			return result;
		}

		toast.danger(`Failed to ${what}`, { description: result.error });
	} catch (error) {
		toast.danger(extractErrorMessage(error, `Failed to ${what}.`));
	}

	return null;
}

function EditMemberForm({ isSaving, member, onSave, xpCurve }: EditMemberFormProps) {
	const schema = memberEditSchema(xpCurve);

	const form = useAppForm({
		defaultValues: memberEditValues(member, xpCurve),
		onSubmit: async ({ value }) => onSave(xpForMemberEdit(parse(schema, value), xpCurve)),
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: schema },
	});

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields
		<form noValidate onSubmit={submitHandler(form)}>
			<Modal.Body className="overflow-visible pt-4">
				<div className="space-y-4">
					<form.Field name="level">
						{(field) => (
							<TextField
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- the dialog opens to type the level
								autoFocus
								isInvalid={!field.state.meta.isValid}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={field.handleChange}
								value={field.state.value}
							>
								<Label>Level</Label>
								<Input {...fieldAria(field)} inputMode="numeric" />
								<FieldError field={field} />
							</TextField>
						)}
					</form.Field>

					<form.Field name="progress">
						{(field) => (
							<div className="flex flex-col gap-1">
								<Text htmlFor="memberProgress">Progress to the next level (%)</Text>
								<Slider
									id="memberProgress"
									max={MAX_PROGRESS}
									min={0}
									onBlur={field.handleBlur}
									onChange={field.handleChange}
									step={1}
									steps={[]}
									value={field.state.value}
								/>
							</div>
						)}
					</form.Field>

					{/* `null` while the inputs are where the member is: their whole percent would read as a change of a few XP */}
					<form.Subscribe selector={(state) => (state.isDefaultValue ? null : state.values)}>
						{(values) => {
							const edit = values && safeParse(schema, values);

							return (
								<p aria-live="polite" className="text-sm tabular-nums">
									<span className="text-muted">XP</span> {member.xp.toLocaleString("en")} <span aria-hidden>→</span>
									<span className="sr-only">to</span>{" "}
									<span className="font-semibold">
										{edit?.success ? xpForMemberEdit(edit.output, xpCurve).toLocaleString("en") : "–"}
									</span>
								</p>
							);
						}}
					</form.Subscribe>

					<p className="text-sm text-muted">
						Role rewards are not updated by this edit. Run <code>/syncrolerewards</code> for {member.user.username} to
						apply them.
					</p>
				</div>
			</Modal.Body>

			<Modal.Footer>
				<Button isDisabled={isSaving} slot="close" variant="secondary">
					Cancel
				</Button>

				<form.Subscribe selector={(state) => state.isDefaultValue}>
					{(isDefaultValue) => (
						<Button isDisabled={isDefaultValue} isPending={isSaving} type="submit" variant="primary">
							{isSaving ? (
								<>
									<Spinner color="current" size="sm" />
									Saving…
								</>
							) : (
								"Save"
							)}
						</Button>
					)}
				</form.Subscribe>
			</Modal.Footer>
		</form>
	);
}

interface MemberAdminActionsProps {
	readonly guildId: Snowflake;
	readonly member: Level;
	/** The guild's XP curve: `xpCurve[i]` is the coefficient of `level^i`. */
	readonly xpCurve: number[];
}

interface EditMemberFormProps extends Omit<MemberAdminActionsProps, "guildId"> {
	readonly isSaving: boolean;
	onSave(xp: number): Promise<void>;
}
