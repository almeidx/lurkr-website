import type { FieldApi, ReactFormExtendedApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { useFormContext } from "@/lib/form.ts";

/**
 * The form around a composite editor, such as the embed builder, whose inputs are fields named under the field it
 * edits (`xpMessageEmbed.fields[1].name`). Those names are built at runtime, so the form's values are untyped here.
 */
export function useNestedForm() {
	return useFormContext() as unknown as ReactFormExtendedApi<
		Record<string, unknown>,
		any,
		any,
		any,
		any,
		any,
		any,
		any,
		any,
		any,
		any,
		any
	>;
}

/**
 * A field of the surrounding form under a name built at runtime: an input of a composite editor. A schema issue at
 * that path is the field's error, to be shown under the input.
 */
export function SubField<Value>({ children, mode, name }: SubFieldProps<Value>) {
	const form = useNestedForm();

	return (
		<form.Field mode={mode} name={name}>
			{(field): ReactNode => children(field as SubFieldApi<Value>)}
		</form.Field>
	);
}

/** A field holding a `Value`, whose form is untyped. */
export type SubFieldApi<Value> = FieldApi<
	any,
	string,
	Value,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any,
	any
>;

interface SubFieldProps<Value> {
	children(field: SubFieldApi<Value>): ReactNode;
	/** `"array"` re-renders the children only when items are added or removed, not when one of them changes. */
	readonly mode?: "array" | "value";
	readonly name: string;
}
