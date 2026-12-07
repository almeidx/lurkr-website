import { Label, ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";

const XP_GAIN_INTERVALS = [
	{ label: "10 seconds", value: 10 * 1000 },
	{ label: "15 seconds", value: 15 * 1000 },
	{ label: "30 seconds", value: 30 * 1000 },
	{ label: "45 seconds", value: 45 * 1000 },
	{ label: "1 minute", value: 60 * 1000 },
	{ label: "1.5 minutes", value: 90 * 1000 },
	{ label: "2 minutes", value: 2 * 60 * 1000 },
	{ label: "3 minutes", value: 3 * 60 * 1000 },
	{ label: "5 minutes", value: 5 * 60 * 1000 },
	{ label: "7 minutes", value: 7 * 60 * 1000 },
	{ label: "10 minutes", value: 10 * 60 * 1000 },
	{ label: "15 minutes", value: 15 * 60 * 1000 },
	{ label: "30 minutes", value: 30 * 60 * 1000 },
	{ label: "1 hour", value: 60 * 60 * 1000 },
	{ label: "3 hours", value: 3 * 60 * 60 * 1000 },
	{ label: "6 hours", value: 6 * 60 * 60 * 1000 },
	{ label: "12 hours", value: 12 * 60 * 60 * 1000 },
	{ label: "24 hours", value: 24 * 60 * 60 * 1000 },
] as const;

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
