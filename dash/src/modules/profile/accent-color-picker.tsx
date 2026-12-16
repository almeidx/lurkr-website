import { Button, Skeleton } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { hexColor, object, pipe, string } from "valibot";
import Palette from "~icons/gravity-ui/palette";
import { ColorPicker } from "@/components/form/color-picker.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { saveAccentColour } from "@/modules/profile/api.ts";
import { averageImageColor } from "@/modules/profile/average-image-color.ts";
import { InlineError, useInlineError } from "@/modules/profile/inline-error.tsx";
import { DEFAULT_ACCENT_COLOR } from "@/modules/profile/rank-card.ts";
import { SectionHeader } from "@/modules/profile/section.tsx";
import { setCurrentUser } from "@/modules/session/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const accentColorSchema = object({ accentColour: pipe(string(), hexColor()) });

interface AccentColorPickerProps {
	readonly avatarUrl: string | null;
	/** The user's accent colour, `null` for the default. */
	readonly savedColor: string | null;
}

export function AccentColorPicker({ avatarUrl, savedColor }: AccentColorPickerProps) {
	const queryClient = useQueryClient();
	const [isInferring, setIsInferring] = useState(false);
	const { error, reportTo, setError } = useInlineError();

	const save = useMutation({
		mutationFn: async (accentColour: string) => saveAccentColour(accentColour),
		...reportTo("Failed to update accent color."),
		onSuccess: (_, accentColour) => setCurrentUser(queryClient, { accentColour }),
	});

	const form = useAppForm({
		defaultValues: { accentColour: (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase() },
		onSubmit: ({ formApi, value }) => save.mutate(value.accentColour, { onSuccess: () => formApi.reset(value) }),
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: accentColorSchema },
	});

	const reset = useMutation({
		mutationFn: async () => saveAccentColour(null),
		...reportTo("Failed to reset accent color."),
		onSuccess: () => {
			setCurrentUser(queryClient, { accentColour: null });
			form.reset({ accentColour: DEFAULT_ACCENT_COLOR });
		},
	});

	async function handleInferFromAvatar() {
		if (!avatarUrl) return;

		setError(null);
		setIsInferring(true);

		try {
			form.setFieldValue("accentColour", await averageImageColor(avatarUrl));
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to get average color from avatar."));
		}
		setIsInferring(false);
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
										setError(null);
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
									<Button isDisabled={save.isPending} type="submit" variant="primary">
										{save.isPending ? "Saving..." : "Save"}
									</Button>
								)
							}
						</form.Subscribe>
						{savedColor && (
							<Button isDisabled={reset.isPending} onPress={() => reset.mutate()} variant="danger">
								{reset.isPending ? "Resetting..." : "Reset"}
							</Button>
						)}
						{avatarUrl && (
							<Button isDisabled={isInferring} onPress={handleInferFromAvatar} variant="secondary">
								{isInferring ? "Calculating..." : "Use Average Avatar Color"}
							</Button>
						)}
					</div>
				</div>

				<InlineError error={error} />
			</form>
		</>
	);
}

export function AccentColorPickerSkeleton() {
	return (
		<>
			<AccentColorHeader />

			<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
				<Skeleton className="h-10 w-36 rounded-xl" />
				<Skeleton className="h-10 w-52 rounded-full" />
			</div>
		</>
	);
}

function AccentColorHeader() {
	return (
		<SectionHeader
			description="Used as the progress bar color of your rank card."
			icon={Palette}
			title="Accent Color"
		/>
	);
}
