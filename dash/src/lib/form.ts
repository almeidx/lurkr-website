import { createFormHook, createFormHookContexts, revalidateLogic } from "@tanstack/react-form";

const { fieldContext, formContext, useFormContext } = createFormHookContexts();

export { useFormContext };

export const { useAppForm } = createFormHook({
	fieldComponents: {},
	fieldContext,
	formComponents: {},
	formContext,
});

/**
 * Every form's `validationLogic`: nothing is checked until the first submit, which checks the whole form, and from then
 * on the form is checked again as its values change, so an error goes as soon as it is fixed. TanStack Form only runs
 * `onDynamic` validators under this logic: a form without it is never validated.
 */
export const formValidationLogic = revalidateLogic({ mode: "submit", modeAfterSubmission: "change" });

/**
 * A `<form>`'s `onSubmit`: the form is submitted by TanStack Form instead of the browser, and a form rendered inside
 * another one's markup, as a dialog's is, doesn't submit that one too.
 */
export function submitHandler(form: { handleSubmit(): Promise<unknown> }) {
	return (event: { preventDefault(): void; stopPropagation(): void }) => {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	};
}

/** The messages of a field's errors, which are a schema's issues or plain strings. */
export function errorMessages(errors: readonly unknown[]): string[] {
	const messages = errors.flatMap((error) => {
		if (typeof error === "string") {
			return [error];
		}

		if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
			return [error.message];
		}

		return [];
	});

	return [...new Set(messages)];
}

/**
 * A form's `onSubmitInvalid`: brings the first field with an error into view and focuses it, once React has rendered
 * the errors. A button can't be `aria-invalid` and is marked `data-invalid`; an error without a control of its own,
 * such as one of a row of a list, is brought into view itself.
 */
export function scrollToFirstError() {
	requestAnimationFrame(() => {
		const invalid = document.querySelector<HTMLElement>(
			'form [aria-invalid="true"], form button[data-invalid="true"], form [data-field-error]',
		);
		invalid?.scrollIntoView({ behavior: "smooth", block: "center" });
		invalid?.focus({ preventScroll: true });
	});
}
