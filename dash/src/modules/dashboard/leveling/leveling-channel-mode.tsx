import { RadioGroup } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Radio } from "@/components/form/radio.tsx";
import { XpChannelMode } from "@/modules/dashboard/api-types.ts";

export function LevelingChannelMode({ field }: { readonly field: AnyFieldApi }) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<div className="flex flex-col gap-2">
			<RadioGroup
				aria-describedby={ariaDescribedBy}
				aria-label="Leveling channel mode"
				className="w-fit"
				isInvalid={ariaInvalid}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				value={field.state.value}
				variant="secondary"
			>
				<Radio value={XpChannelMode.Whitelist}>Allow leveling only in these channels…</Radio>
				<Radio value={XpChannelMode.Blacklist}>Allow leveling in all channels except…</Radio>
			</RadioGroup>

			<FieldError field={field} />
		</div>
	);
}
