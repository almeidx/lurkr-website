import { Button, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useState } from "react";
import { hexColor, object, pipe, string } from "valibot";
import Palette from "~icons/gravity-ui/palette";
import { ColorPicker } from "@/components/form/color-picker.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { api } from "@/lib/api.ts";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { averageImageColor } from "@/modules/profile/average-image-color.ts";
import { DEFAULT_ACCENT_COLOR } from "@/modules/profile/rank-card.ts";
import type { User } from "@/modules/session/api-types.ts";
import { currentUserQueryOptions } from "@/modules/session/api.ts";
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
	const [error, setError] = useState<string | null>(null);

	function setSavedColor(accentColour: string | null) {
		queryClient.setQueryData(currentUserQueryOptions().queryKey, (user): User | null | undefined =>
			user ? { ...user, accentColour } : user,
		);
	}

	const save = useMutation({
		mutationFn: async (accentColour: string) => api.patch("users/@me", { json: { accentColour } }),
		onError: (error) => setError(extractErrorMessage(error, "Failed to update accent color.")),
		onMutate: () => setError(null),
		onSuccess: (_, accentColour) => setSavedColor(accentColour),
	});

	const form = useAppForm({
		defaultValues: { accentColour: (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase() },
		onSubmit: ({ formApi, value }) => save.mutate(value.accentColour, { onSuccess: () => formApi.reset(value) }),
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: accentColorSchema },
	});

	const reset = useMutation({
		mutationFn: async () => api.patch("users/@me", { json: { accentColour: null } }),
		onError: (error) => setError(extractErrorMessage(error, "Failed to reset accent color.")),
		onMutate: () => setError(null),
		onSuccess: () => {
			setSavedColor(null);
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

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	return (
		<AccentColorLayout>
			{/* `noValidate`: the schema is the only validator, and reports its errors under the picker */}
			<form className="space-y-4" noValidate onSubmit={handleSubmit}>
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

				{error && <p className="text-sm text-danger-soft-foreground">{error}</p>}
			</form>
		</AccentColorLayout>
	);
}

export function AccentColorPickerSkeleton() {
	return (
		<AccentColorLayout>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
				<Skeleton className="h-10 w-36 rounded-xl" />
				<Skeleton className="h-10 w-52 rounded-full" />
			</div>
		</AccentColorLayout>
	);
}

function AccentColorLayout({ children }: { readonly children: ReactNode }) {
	return (
		<div className="space-y-4">
			<div>
				<div className="flex items-center gap-2">
					<Palette className="size-5 text-muted" />
					<h3 className={typographyVariants({ type: "h5" }).base()}>Accent Color</h3>
				</div>
				<p className="text-sm text-muted">Used as the progress bar color of your rank card.</p>
			</div>

			{children}
		</div>
	);
}
