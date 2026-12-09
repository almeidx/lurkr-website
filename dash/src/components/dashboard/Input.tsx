import { InputGroup } from "@heroui/react";
import { inputVariants } from "@heroui/styles";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

/**
 * A text box. It takes no `required`, `pattern`, `minLength` or `maxLength`: the form's schema checks the value, and
 * reports its errors under the field.
 */
export function Input({ className, onChange, prefix, ...props }: InputProps) {
	if (prefix) {
		return (
			<InputGroup className={clsx("w-full", className)} isInvalid={props["aria-invalid"] === true} variant="secondary">
				<InputGroup.Prefix>{prefix}</InputGroup.Prefix>
				<InputGroup.Input {...props} className="min-w-0" onChange={(event) => onChange(event.target.value)} />
			</InputGroup>
		);
	}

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
	| "prefix"
	| "ref"
	| "required"
	| "value"
> & {
	readonly id: string;
	onChange(value: string): void;
	readonly placeholder: string;
	/** Shown in the box before the value, saying what it is: the box is then as wide as what it is in. */
	readonly prefix?: ReactNode;
	readonly value: string;
};
