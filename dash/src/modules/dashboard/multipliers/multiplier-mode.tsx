import { Description, Label, ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { XpMultiplierMode } from "@/modules/dashboard/api-types.ts";

/** The modes in the order they are offered, each with what it does to the multipliers that apply to one message. */
const MODES: readonly Mode[] = [
	{
		description: "The multipliers that apply are multiplied together: x2 and x3 give x6. This is the default setting.",
		id: XpMultiplierMode.Multiplicative,
		label: "Multiply",
	},
	{
		description:
			"Each multiplier adds its bonus to the base x1 instead of multiplying: x2 and x3 give x4, and x0.5 and x2 give x1.5.",
		id: XpMultiplierMode.Additive,
		label: "Add",
	},
	{
		description:
			"Only the highest multiplier that applies is used: x2 and x3 give x3. A global multiplier of x1 counts as not set, so a x0.5 channel multiplier still applies on its own.",
		id: XpMultiplierMode.Highest,
		label: "Highest only",
	},
	{
		description:
			"Channel and role multipliers replace the global multiplier instead of stacking with it: with a x2 global multiplier, a x3 channel gives x3. A channel and a role multiplier still multiply with each other.",
		id: XpMultiplierMode.OverrideGlobal,
		label: "Override global",
	},
	{
		description:
			"In a channel with a multiplier, only that multiplier is used: a x3 channel gives x3, even to a member with a x2 role. Everywhere else, the global and role multipliers are multiplied.",
		id: XpMultiplierMode.ChannelFirst,
		label: "Channel first",
	},
	{
		description:
			"For a member with a multiplier role, only that multiplier is used: a x2 role gives x2, even in a x3 channel. For everyone else, the global and channel multipliers are multiplied.",
		id: XpMultiplierMode.RoleFirst,
		label: "Role first",
	},
];

export function MultiplierMode({ field }: { readonly field: AnyFieldApi }) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<div className="flex flex-col gap-2">
			<Select
				aria-describedby={ariaDescribedBy}
				isInvalid={ariaInvalid}
				onBlur={field.handleBlur}
				onChange={(key) => {
					if (key) field.handleChange(key);
				}}
				value={field.state.value}
				variant="secondary"
			>
				<Label>Choose how the multipliers that apply to a message are combined:</Label>

				<Select.Trigger className="w-56">
					<Select.Value />
					<Select.Indicator />
				</Select.Trigger>

				<Select.Popover>
					<ListBox>
						{MODES.map(({ id, label }) => (
							<ListBox.Item id={id} key={id} textValue={label}>
								{label}
								<ListBox.ItemIndicator />
							</ListBox.Item>
						))}
					</ListBox>
				</Select.Popover>
			</Select>

			<FieldError field={field} />

			<Description>{MODES.find(({ id }) => id === field.state.value)?.description}</Description>
		</div>
	);
}

interface Mode {
	readonly description: string;
	readonly id: XpMultiplierMode;
	readonly label: string;
}
