import type { AnyFieldApi } from "@tanstack/react-form";
import parseDuration from "parse-duration";
import prettyMilliseconds from "pretty-ms";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Slider } from "@/components/dashboard/Slider.tsx";
import { limitFor } from "@/lib/guild-config.ts";

const FREE_STEPS = ["0", "1h", "2h", "3h", "4h", "5h", "6h"];
const PREMIUM_STEPS = ["0", "4h", "8h", "12h", "16h", "20h", "24h"];

function formatMinutes(minutes: number): string {
	if (minutes <= 0) return "0m";
	return prettyMilliseconds(minutes * 60_000, { hideYearAndDays: true });
}

function parseMinutes(input: string): number | null {
	const trimmed = input.trim();
	if (!trimmed) return null;
	if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);

	const minutes = parseDuration(trimmed, "m");
	return minutes === null ? null : Math.round(minutes);
}

export function MentionCooldown({ field, premium }: MentionCooldownProps) {
	return (
		<div className="flex flex-col gap-2">
			<Slider
				{...fieldAria(field)}
				id="mentionCooldown"
				max={limitFor("mentionCooldown", premium)}
				min={0}
				mobileStepsToHide={[1, 2, 4, 5]}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				step={1}
				steps={premium ? PREMIUM_STEPS : FREE_STEPS}
				text={{ format: formatMinutes, parse: parseMinutes }}
				value={field.state.value}
			/>

			<FieldError field={field} />
		</div>
	);
}

interface MentionCooldownProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
}
