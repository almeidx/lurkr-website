import { Button, Input, Label, ListBox, Modal, Select, Spinner, TextField, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useRef, useState } from "react";
import { parse, safeParse } from "valibot";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { MAX_XP } from "@/lib/xp-curve.ts";
import { updateUserXp } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import {
	MEMBER_EDITS,
	type MemberEditKind,
	memberEditOf,
	memberEditSchema,
	type MemberEditValues,
	planMemberEdit,
} from "@/routes/levels/$entry/-member-edit.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const DEFAULT_VALUES: MemberEditValues = { amount: "", kind: "add-xp" };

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
				Edit XP or level
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				<Modal.Container placement="top">
					<Modal.Dialog className="sm:max-w-md">
						<Modal.CloseTrigger />
						<Modal.Header>
							<Modal.Heading className="wrap-anywhere">Edit {row.user.username}'s XP or level</Modal.Heading>
						</Modal.Header>

						{/* The form lives while the dialog is open: opening it again starts from an empty one */}
						<EditMemberForm guildId={guildId} onSaved={() => setIsOpen(false)} row={row} xpCurve={xpCurve} />
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

function EditMemberForm({ guildId, onSaved, row, xpCurve }: EditMemberFormProps) {
	const queryClient = useQueryClient();

	const form = useAppForm({
		defaultValues: DEFAULT_VALUES,
		onSubmit: async ({ value }) => {
			const { request } = planMemberEdit(parse(memberEditSchema, value), row, xpCurve);

			try {
				const result = await updateUserXp({ data: { guildId, userId: row.userId, xp: request } });

				if (!result.ok) {
					toast.danger("Failed to edit XP", { description: result.error });
					return;
				}

				toast.success(
					`${row.user.username} now has ${result.level.xp.toLocaleString("en")} XP, at level ${result.level.level.toLocaleString("en")}`,
				);
				// Closed before the leaderboard loads again, or the preview would show the edit made a second time
				onSaved();
				// The leaderboard is keyed by its vanity or by its id: every leaderboard on screen loads again
				await queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
			} catch (error) {
				toast.danger(extractErrorMessage(error, "Failed to edit XP."));
			}
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: memberEditSchema },
	});

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();

		// Enter in the amount box submits again while a save is pending. TanStack Form stops a form that is already
		// submitting only on its first attempt, which a second Enter never is: an "Add XP" would be made twice
		if (!form.state.isSubmitting) {
			void form.handleSubmit();
		}
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields
		<form noValidate onSubmit={handleSubmit}>
			<Modal.Body className="overflow-visible pt-4">
				<div className="space-y-4">
					<form.Field name="kind">
						{(field) => (
							<Select
								className="w-full"
								onBlur={field.handleBlur}
								onChange={(key) => {
									if (key) field.handleChange(key as MemberEditKind);
								}}
								value={field.state.value}
							>
								<Label>Change</Label>
								<Select.Trigger>
									<Select.Value />
									<Select.Indicator />
								</Select.Trigger>
								<Select.Popover>
									<ListBox>
										{MEMBER_EDITS.map((edit) => (
											<ListBox.Item id={edit.kind} key={edit.kind} textValue={edit.label}>
												{edit.label}
												<ListBox.ItemIndicator />
											</ListBox.Item>
										))}
									</ListBox>
								</Select.Popover>
							</Select>
						)}
					</form.Field>

					<form.Field name="amount">
						{(field) => (
							<TextField
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- the dialog opens to type the amount
								autoFocus
								isInvalid={!field.state.meta.isValid}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={field.handleChange}
								value={field.state.value}
							>
								<Label>
									<form.Subscribe selector={(state) => state.values.kind}>
										{(kind) => memberEditOf(kind).amountLabel}
									</form.Subscribe>
								</Label>
								<Input {...fieldAria(field)} inputMode="numeric" />
								<FieldError field={field} />
							</TextField>
						)}
					</form.Field>

					<form.Subscribe selector={(state) => state.values}>
						{(values) => <MemberEditPreview row={row} values={values} xpCurve={xpCurve} />}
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

				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<Button isPending={isSubmitting} type="submit" variant="primary">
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

function MemberEditPreview({ row, values, xpCurve }: MemberEditPreviewProps) {
	const edit = safeParse(memberEditSchema, values);
	const result = edit.success ? planMemberEdit(edit.output, row, xpCurve).result : null;

	return (
		<div aria-live="polite" className="text-sm">
			<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
				<PreviewRow from={row.xp} label="XP" to={result?.xp} />
				<PreviewRow from={row.level} label="Level" to={result?.level} />
			</dl>

			{result?.clamped && (
				<p className="text-warning">
					{result.xp === 0 ? "XP can't go below 0." : `XP can't go above ${MAX_XP.toLocaleString("en")}.`}
				</p>
			)}
		</div>
	);
}

function PreviewRow({ from, label, to }: PreviewRowProps) {
	return (
		<>
			<dt className="text-muted">{label}</dt>
			<dd className="tabular-nums">
				{from.toLocaleString("en")} <span aria-hidden>→</span>
				<span className="sr-only">to</span>{" "}
				<span className="font-semibold">{to === undefined ? "–" : to.toLocaleString("en")}</span>
			</dd>
		</>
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

interface MemberEditPreviewProps {
	readonly row: EditMemberDialogProps["row"];
	readonly values: MemberEditValues;
	readonly xpCurve: EditMemberDialogProps["xpCurve"];
}

interface PreviewRowProps {
	readonly from: number;
	readonly label: string;
	/** `undefined` until the amount typed passes `memberEditSchema`. */
	readonly to: number | undefined;
}
