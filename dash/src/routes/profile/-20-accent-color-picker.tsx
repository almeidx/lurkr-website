import { Button, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import Palette from "~icons/gravity-ui/palette";
import { ColorPicker } from "@/components/dashboard/ColorPicker.tsx";
import { api } from "@/lib/api.ts";
import { currentUserQueryOptions } from "@/routes/guilds/-queries.ts";
import { averageImageColor } from "@/utils/average-image-color.ts";
import { DEFAULT_ACCENT_COLOR } from "@/utils/constants.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

interface AccentColorPickerProps {
	readonly avatarUrl: string | null;
	readonly initialColor: string | null;
}

export function AccentColorPicker({ avatarUrl, initialColor }: AccentColorPickerProps) {
	const queryClient = useQueryClient();
	const [savedColor, setSavedColor] = useState(initialColor);
	const [color, setColor] = useState(() => (initialColor ?? DEFAULT_ACCENT_COLOR).toLowerCase());
	const [isSaving, setIsSaving] = useState(false);
	const [isResetting, setIsResetting] = useState(false);
	const [isInferring, setIsInferring] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const hasChanges = color !== (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase();

	// The page reads the user from the cache when it is opened again
	function setCachedColor(accentColour: string | null) {
		queryClient.setQueryData(currentUserQueryOptions().queryKey, (user) => user && { ...user, accentColour });
	}

	async function handleSave() {
		setError(null);
		setIsSaving(true);

		try {
			await api.patch("users/@me", {
				json: { accentColour: color },
			});

			setSavedColor(color);
			setCachedColor(color);
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to update accent color."));
		}
		setIsSaving(false);
	}

	async function handleInferFromAvatar() {
		if (!avatarUrl) return;

		setError(null);
		setIsInferring(true);

		try {
			setColor(await averageImageColor(avatarUrl));
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to get average color from avatar."));
		}
		setIsInferring(false);
	}

	async function handleReset() {
		setError(null);
		setIsResetting(true);

		try {
			await api.patch("users/@me", {
				json: { accentColour: null },
			});

			setSavedColor(null);
			setCachedColor(null);
			setColor(DEFAULT_ACCENT_COLOR);
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to reset accent color."));
		}
		setIsResetting(false);
	}

	return (
		<AccentColorLayout>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
				<ColorPicker
					aria-label="Accent color"
					onChange={(next) => {
						setColor(next);
						setError(null);
					}}
					value={color}
				/>

				<div className="flex flex-wrap gap-2">
					{hasChanges && (
						<Button isDisabled={isSaving} onPress={handleSave} variant="primary">
							{isSaving ? "Saving..." : "Save"}
						</Button>
					)}
					{savedColor && (
						<Button isDisabled={isResetting} onPress={handleReset} variant="danger">
							{isResetting ? "Resetting..." : "Reset"}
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
