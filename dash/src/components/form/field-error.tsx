import type { AnyFieldApi } from "@tanstack/react-form";
import { errorMessages } from "@/lib/form.ts";

/** The errors of `field`, shown under its input once the form has been submitted. */
export function FieldError({ field }: { readonly field: AnyFieldApi }) {
	return <ErrorMessages data-field-error id={fieldErrorId(field)} messages={errorMessages(field.state.meta.errors)} />;
}

/** Errors under the input they are about, which names them by `id` (`aria-describedby`). Nothing without `messages`. */
export function ErrorMessages({ messages, ...props }: ErrorMessagesProps) {
	if (!messages.length) {
		return null;
	}

	return (
		<div {...props} className="flex flex-col gap-0.5 text-sm text-danger" role="alert">
			{messages.map((message) => (
				<p key={message}>{message}</p>
			))}
		</div>
	);
}

/** The id of a field's error, for its input's `aria-describedby`. */
export function fieldErrorId(field: AnyFieldApi) {
	return `${field.name}-error`;
}

/** Props marking an input as `field`'s and as invalid while it shows an error. */
export function fieldAria(field: AnyFieldApi) {
	const invalid = !field.state.meta.isValid;

	return {
		"aria-describedby": invalid ? fieldErrorId(field) : undefined,
		"aria-invalid": invalid || undefined,
	};
}

interface ErrorMessagesProps {
	/** Marks the errors of a field, which a submit that failed brings into view (`scrollToFirstError`). */
	readonly "data-field-error"?: true;
	readonly id: string;
	readonly messages: readonly string[];
}

/** The props that bind a picker to `field`, which holds the ids of the picked options (`string[]`). */
export function selectionProps(field: AnyFieldApi) {
	return {
		...fieldAria(field),
		onBlur: field.handleBlur,
		onChange: field.handleChange,
		value: field.state.value,
	};
}

/** The props that bind a picker to `field`, which holds the id of the one option picked, or `null`. */
export function singlePickProps(field: AnyFieldApi) {
	const id: string | null = field.state.value;

	return {
		...fieldAria(field),
		max: 1,
		onBlur: field.handleBlur,
		onChange: (ids: string[]) => field.handleChange(ids[0] ?? null),
		value: id === null ? [] : [id],
	};
}
