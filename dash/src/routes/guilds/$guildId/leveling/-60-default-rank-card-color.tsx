import type { AnyFieldApi } from "@tanstack/react-form";
import { ColorPicker } from "@/components/dashboard/ColorPicker.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";

export function DefaultRankCardColor({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<ColorPicker
				{...fieldAria(field)}
				aria-label="Rank card colour"
				id="accentColour"
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				value={field.state.value}
			/>

			<FieldError field={field} />
		</div>
	);
}
