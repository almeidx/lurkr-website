import { Button, Input, Label, Modal, Spinner, TextField, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useRef, useState } from "react";
import { parse, safeParse } from "valibot";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Slider } from "@/components/dashboard/Slider.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { updateUserXp } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import {
	MAX_PROGRESS,
	memberEditSchema,
	type MemberEditValues,
	memberEditValues,
	xpForMemberEdit,
} from "@/routes/levels/$entry/-member-edit.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function EditMemberDialog({ guildId, row, xpCurve }: EditMemberDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		setIsOpen(true);
	}

	return (
		<>
			<Button onPress={handleOpen} ref={triggerRef} size="sm" variant="secondary">
				Edit level
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				<Modal.Container placement="top">
					<Modal.Dialog className="sm:max-w-md">
						<Modal.CloseTrigger />
						<Modal.Header>
							<Modal.Heading className="wrap-anywhere">Edit {row.user.username}'s level</Modal.Heading>
						</Modal.Header>

						{/* The form lives while the dialog is open: opening it again starts from where the member is */}
						<EditMemberForm guildId={guildId} onSaved={() => setIsOpen(false)} row={row} xpCurve={xpCurve} />
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

function EditMemberForm({ guildId, onSaved, row, xpCurve }: EditMemberFormProps) {
	const queryClient = useQueryClient();
	const schema = memberEditSchema(xpCurve);

	const form = useAppForm({
		defaultValues: memberEditValues(row, xpCurve),
		onSubmit: async ({ value }) => {
			const xp = xpForMemberEdit(parse(schema, value), xpCurve);

			try {
				const result = await updateUserXp({ data: { guildId, userId: row.userId, xp } });

				if (!result.ok) {
					toast.danger("Failed to edit level", { description: result.error });
					return;
				}

				toast.success(
					`${row.user.username} now has ${result.level.xp.toLocaleString("en")} XP, at level ${result.level.level.toLocaleString("en")}`,
				);
				// Closed before the leaderboard loads again, which would move the inputs to the saved level under the manager
				onSaved();
				// The leaderboard is keyed by its vanity or by its id: every leaderboard on screen loads again
				await queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
			} catch (error) {
				toast.danger(extractErrorMessage(error, "Failed to edit level."));
			}
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: schema },
	});

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();

		// Enter in the level box submits again while a save is pending. TanStack Form stops a form that is already
		// submitting only on its first attempt, which a second Enter never is
		if (!form.state.isSubmitting) {
			void form.handleSubmit();
		}
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields
		<form noValidate onSubmit={handleSubmit}>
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

					<form.Subscribe selector={(state) => (state.isDefaultValue ? null : state.values)}>
						{(values) => <XpPreview from={row.xp} values={values} xpCurve={xpCurve} />}
					</form.Subscribe>

					<p className="text-sm text-muted">
						Role rewards are not updated by this edit. Run <code>/syncrolerewards</code> for {row.user.username} to
						apply them.
					</p>
				</div>
			</Modal.Body>

			<Modal.Footer>
				<Button slot="close" variant="secondary">
					Cancel
				</Button>

				<form.Subscribe selector={(state) => [state.isSubmitting, state.isDefaultValue] as const}>
					{([isSubmitting, isDefaultValue]) => (
						<Button isDisabled={isDefaultValue} isPending={isSubmitting} type="submit" variant="primary">
							{isSubmitting ? (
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

function XpPreview({ from, values, xpCurve }: XpPreviewProps) {
	const edit = values && safeParse(memberEditSchema(xpCurve), values);

	return (
		<p aria-live="polite" className="text-sm tabular-nums">
			<span className="text-muted">XP</span> {from.toLocaleString("en")} <span aria-hidden>→</span>
			<span className="sr-only">to</span>{" "}
			<span className="font-semibold">
				{edit?.success ? xpForMemberEdit(edit.output, xpCurve).toLocaleString("en") : "–"}
			</span>
		</p>
	);
}

interface EditMemberDialogProps {
	readonly guildId: Snowflake;
	readonly row: GetLevelsResponse["levels"][number];
	readonly xpCurve: GetLevelsResponse["xpCurve"];
}

interface EditMemberFormProps extends EditMemberDialogProps {
	onSaved(): void;
}

interface XpPreviewProps {
	/** The XP the member has. */
	readonly from: number;
	/** `null` while the inputs are where the member is: their whole percent would read as a change of a few XP. */
	readonly values: MemberEditValues | null;
	readonly xpCurve: EditMemberDialogProps["xpCurve"];
}
