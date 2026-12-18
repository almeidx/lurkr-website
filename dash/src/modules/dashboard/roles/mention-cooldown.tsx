import type { AnyFieldApi } from "@tanstack/react-form";
import parseDuration from "parse-duration";
import prettyMilliseconds from "pretty-ms";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { Text } from "@/components/form/text.tsx";
import { INACTIVE_LABEL, InactiveList, InactiveWarning, useIsLoadedValue } from "@/modules/dashboard/inactive-list.tsx";
import { limitFor } from "@/modules/dashboard/limits.ts";
import { sliderMarks } from "@/modules/dashboard/roles/slider-marks.ts";
import { Time } from "@/utils/time.ts";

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

/**
 * The cooldown of `field`, in minutes, up to the guild's limit, and under it the stored cooldown it is capped from when
 * that is inactive, held by the form's `inactive.mentionCooldown` in milliseconds.
 */
export function MentionCooldown({ field, premium }: MentionCooldownProps) {
	const max = limitFor("mentionCooldown", premium);
	const isLoaded = useIsLoadedValue(field);
	// From none to the longest cooldown of the guild, in hours
	const marks = sliderMarks(max, (minutes) => (minutes ? `${(minutes * Time.Minutes) / Time.Hours}h` : "0"));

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
					{...marks}
					id={field.name}
					max={max}
					min={0}
					onBlur={field.handleBlur}
					onChange={field.handleChange}
					step={1}
					text={{ format: formatMinutes, parse: parseMinutes }}
					value={field.state.value}
				/>

				<FieldError field={field} />

				<SubField<number | null> name="inactive.mentionCooldown">
					{(inactive) => {
						if (inactive.state.value === null) return null;

						const stored = formatMinutes(inactive.state.value / Time.Minutes);

						return (
							<>
								<InactiveList
									item={() => ({ name: stored })}
									label={`${INACTIVE_LABEL}, capped at ${formatMinutes(max)}`}
									onChange={() => inactive.handleChange(null)}
									value={[String(inactive.state.value)]}
								/>

								{isLoaded ? null : <InactiveWarning values={`inactive cooldown of ${stored}`} />}
							</>
						);
					}}
				</SubField>
			</div>
		</>
	);
}

interface MentionCooldownProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
}
