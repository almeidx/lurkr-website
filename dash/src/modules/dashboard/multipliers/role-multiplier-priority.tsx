import { RadioGroup } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Radio } from "@/components/form/radio.tsx";

export function RoleMultiplierPriority({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<RadioGroup
				{...fieldAria(field)}
				aria-label="Role multiplier priority"
				className="w-fit"
				onBlur={field.handleBlur}
				onChange={(value) => field.handleChange(value === "true")}
				value={String(field.state.value)}
				variant="secondary"
			>
				<Radio value="false">Highest multiplier value</Radio>
				<Radio value="true">Highest role in the hierarchy</Radio>
			</RadioGroup>

			<FieldError field={field} />
		</div>
	);
}
