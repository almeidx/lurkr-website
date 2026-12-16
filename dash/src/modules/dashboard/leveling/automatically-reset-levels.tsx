import { Checkbox } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";

export function AutomaticallyResetLevels({ banField, leaveField }: AutomaticallyResetLevelsProps) {
	return (
		<div className="flex flex-col gap-3">
			<ResetCheckbox field={leaveField}>When the user leaves</ResetCheckbox>

			<ResetCheckbox field={banField}>When the user is banned</ResetCheckbox>
		</div>
	);
}

function ResetCheckbox({ children, field }: ResetCheckboxProps) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<>
			<Checkbox
				aria-describedby={ariaDescribedBy}
				id={field.name}
				isInvalid={ariaInvalid}
				isSelected={field.state.value}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				variant="secondary"
			>
				<Checkbox.Content>
					<Checkbox.Control>
						<Checkbox.Indicator />
					</Checkbox.Control>

					{children}
				</Checkbox.Content>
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
}
