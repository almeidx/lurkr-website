import type { AnyFieldApi } from "@tanstack/react-form";
import type { PropsWithChildren } from "react";
import type { DocsProps } from "@/components/docs-bubble.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Text } from "@/components/form/text.tsx";
import { Toggle } from "@/components/form/toggle.tsx";

/** The switch of `field` (`boolean`), after its label (`children`) and with its errors. Its id is the field's name. */
export function ToggleField({ children, field, ...docs }: ToggleFieldProps) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text {...docs} htmlFor={field.name}>
					{children}
				</Text>

				<Toggle
					{...fieldAria(field)}
					checked={field.state.value}
					id={field.name}
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}

type ToggleFieldProps = DocsProps & PropsWithChildren<{ readonly field: AnyFieldApi }>;
