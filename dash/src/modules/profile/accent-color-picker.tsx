import { Button } from "@heroui/react";
import { notifyManager, useMutation, useQueryClient } from "@tanstack/react-query";
import { hexColor, object, pipe, string } from "valibot";
import { ColorPicker } from "@/components/form/color-picker.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { AccentColorHeader } from "@/modules/profile/accent-color-picker-skeleton.tsx";
import { saveAccentColour } from "@/modules/profile/api.ts";
import { averageImageColor } from "@/modules/profile/average-image-color.ts";
import { InlineError } from "@/modules/profile/inline-error.tsx";
import { DEFAULT_ACCENT_COLOR } from "@/modules/profile/rank-card.ts";
import { useSectionWork } from "@/modules/profile/use-section-work.ts";
import { setCurrentUser } from "@/modules/session/api.ts";

const accentColorSchema = object({ accentColour: pipe(string(), hexColor()) });

interface AccentColorPickerProps {
	readonly avatarUrl: string | null;
	/** The user's accent colour, `null` for the default. */
	readonly savedColor: string | null;
}

export function AccentColorPicker({ avatarUrl, savedColor }: AccentColorPickerProps) {
	const queryClient = useQueryClient();
	const { claimField, edited, error, fail, isReading, startRead, startWrite, write } = useSectionWork<
		"resetting" | "saving"
	>();

	const mutation = useMutation({
		mutationFn: async (accentColour: string | null) => saveAccentColour(accentColour),
		onSuccess: (_, accentColour) => setCurrentUser(queryClient, { accentColour }),
		// A write outlives the page: one started after coming back waits for it
		scope: { id: "accent-colour" },
	});

	const form = useAppForm({
		defaultValues: { accentColour: (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase() },
		onSubmit: ({ value: { accentColour } }) => {
			const task = startWrite("saving");
			if (!task) return;

			mutation.mutate(accentColour, {
				onError: (error) => fail(task, error, "Failed to update accent color."),
				onSuccess: () => showSaved(task, accentColour),
			});
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: accentColorSchema },
	});

	/** Resets the form to what was saved. A colour picked during the write stays in the field, to be saved next. */
	function showSaved(task: symbol, accentColour: string) {
		// After the query's own notification: a render with the old saved value would put that back in the field first
		notifyManager.schedule(() => {
			const picked = form.state.values.accentColour;

			form.reset({ accentColour });
			if (!claimField(task)) form.setFieldValue("accentColour", picked);
		});
	}

	function handleReset() {
		const task = startWrite("resetting");
		if (!task) return;

		mutation.mutate(null, {
			onError: (error) => fail(task, error, "Failed to reset accent color."),
			onSuccess: () => showSaved(task, DEFAULT_ACCENT_COLOR),
		});
	}

	async function handleInferFromAvatar() {
		const task = avatarUrl && startRead();
		if (!task) return;

		try {
			const average = await averageImageColor(avatarUrl);
			if (claimField(task)) form.setFieldValue("accentColour", average);
		} catch (error) {
			fail(task, error, "Failed to get average color from avatar.");
		}
	}

	return (
		<>
			<AccentColorHeader />

			{/* `noValidate`: the schema is the only validator, and reports its errors under the picker */}
			<form className="space-y-4" noValidate onSubmit={submitHandler(form)}>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
					<form.Field name="accentColour">
						{(field) => (
							<div className="space-y-1">
								<ColorPicker
									{...fieldAria(field)}
									aria-label="Accent color"
									onBlur={field.handleBlur}
									onChange={(next) => {
										field.handleChange(next);
										edited();
									}}
									value={field.state.value}
								/>
								<FieldError field={field} />
							</div>
						)}
					</form.Field>

					<div className="flex flex-wrap gap-2">
						<form.Subscribe selector={(state) => state.isDefaultValue}>
							{(isDefaultValue) =>
								isDefaultValue ? null : (
									<Button isDisabled={write !== null} type="submit" variant="primary">
										{write === "saving" ? "Saving..." : "Save"}
									</Button>
								)
							}
						</form.Subscribe>
						{savedColor && (
							<Button isDisabled={write !== null} onPress={handleReset} variant="danger">
								{write === "resetting" ? "Resetting..." : "Reset"}
							</Button>
						)}
						{avatarUrl && (
							<Button isDisabled={isReading || write !== null} onPress={handleInferFromAvatar} variant="secondary">
								{isReading ? "Calculating..." : "Use Average Avatar Color"}
							</Button>
						)}
					</div>
				</div>

				<InlineError error={error} />
			</form>
		</>
	);
}
