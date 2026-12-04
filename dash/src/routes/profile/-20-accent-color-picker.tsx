import {
	Button,
	ColorArea,
	ColorField,
	ColorPicker,
	ColorSlider,
	ColorSwatch,
	Label,
	parseColor,
	Typography,
} from "@heroui/react";
import { useState } from "react";
import Palette from "~icons/gravity-ui/palette";
import { api } from "@/lib/api.ts";
import { averageImageColor } from "@/utils/average-image-color.ts";
import { DEFAULT_ACCENT_COLOR } from "@/utils/constants.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

interface AccentColorPickerProps {
	readonly avatarUrl: string | null;
	readonly initialColor: string | null;
}

export function AccentColorPicker({ avatarUrl, initialColor }: AccentColorPickerProps) {
	const [savedColor, setSavedColor] = useState(initialColor);
	const [color, setColor] = useState(() => parseColor(initialColor ?? DEFAULT_ACCENT_COLOR));
	const [isSaving, setIsSaving] = useState(false);
	const [isResetting, setIsResetting] = useState(false);
	const [isInferring, setIsInferring] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const currentHex = color.toString("hex").toLowerCase();
	const hasChanges = currentHex !== (savedColor ?? DEFAULT_ACCENT_COLOR).toLowerCase();

	async function handleSave() {
		setError(null);
		setIsSaving(true);

		try {
			await api.patch("users/@me", {
				json: { accentColour: currentHex },
			});

			setSavedColor(currentHex);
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
			const hex = await averageImageColor(avatarUrl);
			setColor(parseColor(hex));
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
			setColor(parseColor(DEFAULT_ACCENT_COLOR));
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to reset accent color."));
		}
		setIsResetting(false);
	}

	return (
		<div className="space-y-4">
			<div>
				<div className="flex items-center gap-2">
					<Palette className="size-5 text-muted" />
					<Typography render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>} type="h5">
						Accent Color
					</Typography>
				</div>
				<p className="text-sm text-muted">Used as the progress bar color of your rank card.</p>
			</div>

			<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
				<ColorPicker
					onChange={(c) => {
						setColor(c);
						setError(null);
					}}
					value={color}
				>
					<ColorPicker.Trigger>
						<ColorSwatch shape="square" size="lg" />
						<Label className="font-mono text-sm">{currentHex}</Label>
					</ColorPicker.Trigger>
					<ColorPicker.Popover className="gap-2">
						<ColorArea
							aria-label="Color area"
							className="max-w-full"
							colorSpace="hsb"
							xChannel="saturation"
							yChannel="brightness"
						>
							<ColorArea.Thumb />
						</ColorArea>
						<ColorSlider aria-label="Hue slider" channel="hue" className="gap-1 px-1" colorSpace="hsb">
							<Label>Hue</Label>
							<ColorSlider.Output className="text-muted" />
							<ColorSlider.Track>
								<ColorSlider.Thumb />
							</ColorSlider.Track>
						</ColorSlider>
						<ColorField aria-label="Hex color">
							<ColorField.Group variant="secondary">
								<ColorField.Prefix>
									<ColorSwatch size="xs" />
								</ColorField.Prefix>
								<ColorField.Input />
							</ColorField.Group>
						</ColorField>
					</ColorPicker.Popover>
				</ColorPicker>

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
		</div>
	);
}
