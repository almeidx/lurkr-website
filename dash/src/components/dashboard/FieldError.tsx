import type { AnyFieldApi } from "@tanstack/react-form";
import { errorMessages } from "@/lib/form.ts";

/** The errors of `field`, shown under its input once the form has been submitted. */
export function FieldError({ field }: { readonly field: AnyFieldApi }) {
	const messages = errorMessages(field.state.meta.errors);

	if (!messages.length) {
		return null;
	}

	return (
		<div className="flex flex-col gap-0.5 text-sm text-danger" data-field-error id={fieldErrorId(field)} role="alert">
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
