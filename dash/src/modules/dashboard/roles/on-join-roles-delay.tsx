import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { MAX_AUTO_ROLE_TIMEOUT } from "@/modules/dashboard/roles/limits.ts";

export function OnJoinRolesDelay({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<Slider
				{...fieldAria(field)}
				id="autoRoleTimeout"
				max={MAX_AUTO_ROLE_TIMEOUT}
				min={0}
				mobileStepsToHide={[1, 2, 4, 5]}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				step={1}
				steps={["0m", "5m", "10m", "15m", "20m", "25m", "30m"]}
				value={field.state.value}
			/>

			<FieldError field={field} />
		</div>
	);
}
