import { inputVariants } from "@heroui/styles";
import clsx from "clsx";
import type { ComponentProps } from "react";

/**
 * A text box. It takes no `required`, `pattern`, `minLength` or `maxLength`: the form's schema checks the value, and
 * reports its errors under the field.
 */
export function Input({ className, onChange, ...props }: InputProps) {
	return (
		<input
			{...props}
			className={inputVariants({ className: clsx("max-w-3xl min-w-48", className), variant: "secondary" })}
			onChange={(event) => onChange(event.target.value)}
		/>
	);
}

type InputProps = Omit<
	ComponentProps<"input">,
	| "defaultValue"
	| "id"
	| "maxLength"
	| "minLength"
	| "name"
	| "onChange"
	| "pattern"
	| "placeholder"
	| "required"
	| "value"
> & {
	readonly id: string;
	onChange(value: string): void;
	readonly placeholder: string;
	readonly value: string;
};
