import type { AnyFieldApi } from "@tanstack/react-form";
import parseDuration from "parse-duration";
import prettyMilliseconds from "pretty-ms";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { Text } from "@/components/form/text.tsx";
import { limitFor } from "@/modules/dashboard/limits.ts";
import { Time } from "@/utils/time.ts";

const MARKS = 6;

function formatMinutes(minutes: number): string {
	if (minutes <= 0) return "0m";
	return prettyMilliseconds(minutes * Time.Minutes, { hideYearAndDays: true });
}

function parseMinutes(input: string): number | null {
	const trimmed = input.trim();
	if (!trimmed) return null;
	if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);

	const minutes = parseDuration(trimmed, "m");
	return minutes === null ? null : Math.round(minutes);
}

export function MentionCooldown({ field, premium }: MentionCooldownProps) {
	const max = limitFor("mentionCooldown", premium);
	// The scale under the slider: from none to the longest cooldown of the guild, in hours
	const hoursPerMark = (max * Time.Minutes) / Time.Hours / MARKS;
	const steps = Array.from({ length: MARKS + 1 }, (_, mark) => (mark ? `${hoursPerMark * mark}h` : "0"));

	return (
		<>
			<Text
				docsPath="/guides/automatic-role-mention-cooldown#setting-up-the-cooldown-time"
				htmlFor={field.name}
				tooltip="Choose the time it takes to mention the role(s) again after they were first mentioned."
			>
				Set how long the roles will be unmentionable for…
			</Text>

			<div className="flex flex-col gap-2">
				<Slider
					{...fieldAria(field)}
					id={field.name}
					max={max}
					min={0}
					mobileStepsToHide={[1, 2, 4, 5]}
					onBlur={field.handleBlur}
					onChange={field.handleChange}
					step={1}
					steps={steps}
					text={{ format: formatMinutes, parse: parseMinutes }}
					value={field.state.value}
				/>

				<FieldError field={field} />
			</div>
		</>
	);
}

interface MentionCooldownProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
}
