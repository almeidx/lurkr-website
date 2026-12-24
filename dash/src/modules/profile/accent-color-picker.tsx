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
	const { edited, error, fail, start, succeed, work } = useSectionWork<"inferring" | "resetting" | "saving">();

	const write = useMutation({
		mutationFn: async (accentColour: string | null) => saveAccentColour(accentColour),
		onSuccess: (_, accentColour) => setCurrentUser(queryClient, { accentColour }),
		// A write outlives the page: one started after coming back waits for it
		scope: { id: "accent-colour" },
	});

	const form = useAppForm({
		defaultValues: { accentColour: (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase() },
		onSubmit: ({ value: { accentColour } }) => {
			if (!start("saving")) return;

			write.mutate(accentColour, {
				onError: (error) => fail(error, "Failed to update accent color."),
				onSuccess: () => showSaved(accentColour),
			});
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: accentColorSchema },
	});

	/** Resets the form to what was saved. A colour picked during the write stays in the field, to be saved next. */
	function showSaved(accentColour: string) {
		// After the query's own notification: a render with the old saved value would put that back in the field first
		notifyManager.schedule(() => {
			const picked = form.state.values.accentColour;

			form.reset({ accentColour });
			if (succeed()) form.setFieldValue("accentColour", picked);
		});
	}

	function handleReset() {
		if (!start("resetting")) return;

		write.mutate(null, {
			onError: (error) => fail(error, "Failed to reset accent color."),
			onSuccess: () => showSaved(DEFAULT_ACCENT_COLOR),
		});
	}

	async function handleInferFromAvatar() {
		if (!avatarUrl || !start("inferring")) return;

		try {
			const average = await averageImageColor(avatarUrl);
			if (!succeed()) form.setFieldValue("accentColour", average);
		} catch (error) {
			fail(error, "Failed to get average color from avatar.");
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
									<Button isDisabled={work !== null} type="submit" variant="primary">
										{work === "saving" ? "Saving..." : "Save"}
									</Button>
								)
							}
						</form.Subscribe>
						{savedColor && (
							<Button isDisabled={work !== null} onPress={handleReset} variant="danger">
								{work === "resetting" ? "Resetting..." : "Reset"}
							</Button>
						)}
						{avatarUrl && (
							<Button isDisabled={work !== null} onPress={handleInferFromAvatar} variant="secondary">
								{work === "inferring" ? "Calculating..." : "Use Average Avatar Color"}
							</Button>
						)}
					</div>
				</div>

				<InlineError error={error} />
			</form>
		</>
	);
}
