import type { AnyFieldApi } from "@tanstack/react-form";
import { Checkbox } from "@/components/dashboard/Checkbox.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";

export function AutomaticallyResetLevels({ banField, leaveField }: AutomaticallyResetLevelsProps) {
	return (
		<div className="flex flex-col gap-3">
			<ResetCheckbox field={leaveField} id="autoResetLevelsLeave">
				When the user leaves
			</ResetCheckbox>

			<ResetCheckbox field={banField} id="autoResetLevelsBan">
				When the user is banned
			</ResetCheckbox>
		</div>
	);
}

function ResetCheckbox({ children, field, id }: ResetCheckboxProps) {
	return (
		<>
			<Checkbox
				{...fieldAria(field)}
				checked={field.state.value}
				id={id}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
			>
				{children}
			</Checkbox>

			<FieldError field={field} />
		</>
	);
}

interface AutomaticallyResetLevelsProps {
	readonly banField: AnyFieldApi;
	readonly leaveField: AnyFieldApi;
}

interface ResetCheckboxProps {
	readonly children: string;
	readonly field: AnyFieldApi;
	readonly id: string;
}
