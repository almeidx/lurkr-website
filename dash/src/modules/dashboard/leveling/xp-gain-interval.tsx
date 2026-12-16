import { Label, ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { MAX_XP_GAIN_INTERVAL, MIN_XP_GAIN_INTERVAL } from "@/modules/dashboard/leveling/limits.ts";
import { Time } from "@/utils/time.ts";

const UNITS = [
	{ length: Time.Hours, name: "hour" },
	{ length: Time.Minutes, name: "minute" },
	{ length: Time.Seconds, name: "second" },
];

/** The cooldowns to pick from, from the shortest the schema takes to the longest, each named in its largest unit. */
const XP_GAIN_INTERVALS = [
	MIN_XP_GAIN_INTERVAL,
	15 * Time.Seconds,
	30 * Time.Seconds,
	45 * Time.Seconds,
	Time.Minutes,
	1.5 * Time.Minutes,
	2 * Time.Minutes,
	3 * Time.Minutes,
	5 * Time.Minutes,
	7 * Time.Minutes,
	10 * Time.Minutes,
	15 * Time.Minutes,
	30 * Time.Minutes,
	Time.Hours,
	3 * Time.Hours,
	6 * Time.Hours,
	12 * Time.Hours,
	MAX_XP_GAIN_INTERVAL,
].map((value) => {
	const unit = UNITS.find(({ length }) => value >= length)!;
	const count = value / unit.length;

	return { label: `${count} ${unit.name}${count === 1 ? "" : "s"}`, value };
});

export function XpGainInterval({ field }: { readonly field: AnyFieldApi }) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<div className="flex flex-col gap-2">
			<Select
				aria-describedby={ariaDescribedBy}
				isInvalid={ariaInvalid}
				onBlur={field.handleBlur}
				onChange={(key) => {
					if (key) field.handleChange(Number(key));
				}}
				placeholder="Select cooldown time"
				value={String(field.state.value)}
				variant="secondary"
			>
				<div className="flex items-center">
					<Label>Choose how long users must wait between XP-earning messages…</Label>

					<DocsBubble
						path="/guides/leveling-automation#xp-gain-cooldown"
						tooltip="This prevents users from spamming messages to gain XP quickly. Only messages sent after this cooldown period will count towards XP gain."
					/>
				</div>

				<Select.Trigger className="w-48">
					<Select.Value />
					<Select.Indicator />
				</Select.Trigger>

				<Select.Popover maxHeight={256}>
					<ListBox>
						{XP_GAIN_INTERVALS.map(({ value, label }) => (
							<ListBox.Item id={value.toString()} key={value} textValue={label}>
								{label}
								<ListBox.ItemIndicator />
							</ListBox.Item>
						))}
					</ListBox>
				</Select.Popover>
			</Select>

			<FieldError field={field} />
		</div>
	);
}
