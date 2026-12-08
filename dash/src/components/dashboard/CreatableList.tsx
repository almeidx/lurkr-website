import { CloseButton, FieldError as HeroFieldError, InputGroup, Tag, TagGroup, TextField } from "@heroui/react";
import { type AnyFieldApi, useSelector } from "@tanstack/react-form";
import { type KeyboardEvent, type PropsWithChildren, useState } from "react";
import { FieldError, fieldErrorId } from "@/components/dashboard/FieldError.tsx";
import { errorMessages } from "@/lib/form.ts";

/**
 * The entries of `field` (`string[]`), up to `max` of them, which the user types in: Enter or Tab adds what was typed.
 * The errors of the list and of its entries (`field[1]`) are shown under the input.
 */
export function CreatableList({ children, field, inputId, max, placeholder }: CreatableListProps) {
	const [inputValue, setInputValue] = useState("");
	const values: readonly string[] = field.state.value;

	// An entry is a tag, not an input of its own: its errors are read from the form, each after the entry it is about
	const entryErrors = useSelector(
		field.form.store,
		(state) =>
			values.flatMap((value, index) =>
				errorMessages(state.fieldMeta[`${field.name}[${index}]`]?.errors ?? []).map(
					(message) => `“${value}”: ${message}`,
				),
			),
		{ compare: sameMessages },
	);

	const labelId = `${inputId}-label`;
	const entryErrorsId = `${inputId}-entry-errors`;
	const isFull = values.length >= max;
	// About the typed text, which isn't in the value: the schema can't report it
	const fullError = isFull && inputValue ? `At most ${max} entries: remove one to add another.` : null;
	const isListInvalid = !field.state.meta.isValid;
	const describedBy = [isListInvalid && fieldErrorId(field), entryErrors.length && entryErrorsId].filter(Boolean);

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (inputValue) {
			if (event.key === "Enter" || event.key === "Tab") {
				if (isFull) {
					// What was typed stays in the input, under which the reason is. Tab moves on, Enter doesn't submit the form.
					if (event.key === "Enter") event.preventDefault();
					return;
				}

				field.handleChange([...new Set([...values, inputValue])]);
				setInputValue("");
				event.preventDefault();
			}
		} else if (event.key === "Backspace" || event.key === "Delete") {
			field.handleChange(values.slice(0, -1));
		} else if (event.key === " ") {
			// An entry can't start with a typed space
			event.preventDefault();
		}
	}

	return (
		<div className="flex flex-col gap-2">
			<label htmlFor={inputId} id={labelId}>
				{children}
			</label>

			<TextField
				aria-describedby={describedBy.length ? describedBy.join(" ") : undefined}
				aria-labelledby={labelId}
				className="max-w-3xl gap-0"
				id={inputId}
				isInvalid={fullError !== null || isListInvalid || entryErrors.length > 0}
				onChange={setInputValue}
				value={inputValue}
			>
				<InputGroup className="w-full flex-wrap" variant="secondary">
					{values.length ? (
						<TagGroup
							aria-labelledby={labelId}
							className="max-w-full py-2 ps-3"
							onRemove={(keys) => field.handleChange(values.filter((value) => !keys.has(value)))}
							size="sm"
							variant="surface"
						>
							<TagGroup.List>
								{values.map((value) => (
									<Tag className="max-w-full" id={value} key={value} textValue={value}>
										<span className="truncate whitespace-pre">{value}</span>
										<Tag.RemoveButton aria-label="Remove" />
									</Tag>
								))}
							</TagGroup.List>
						</TagGroup>
					) : null}

					<InputGroup.Input
						className="min-w-24"
						onBlur={() => {
							// Text that a full list refused stays, to be added once there is room for it
							if (!isFull) setInputValue("");
							field.handleBlur();
						}}
						onKeyDown={handleKeyDown}
						placeholder={values.length ? undefined : placeholder}
					/>

					{values.length ? (
						<CloseButton
							aria-label="Remove all"
							className="me-2 bg-transparent"
							excludeFromTabOrder
							onPress={() => field.handleChange([])}
						/>
					) : null}
				</InputGroup>

				{/* A live region, for the error to be read out when it appears while the input has the focus */}
				<div aria-live="polite">
					<HeroFieldError className="mt-1">{fullError}</HeroFieldError>
				</div>
			</TextField>

			<FieldError field={field} />

			{entryErrors.length ? (
				<div className="flex flex-col gap-0.5 text-sm text-danger" id={entryErrorsId} role="alert">
					{entryErrors.map((message) => (
						<p key={message}>{message}</p>
					))}
				</div>
			) : null}
		</div>
	);
}

function sameMessages(a: readonly string[], b: readonly string[]) {
	return a.length === b.length && a.every((message, index) => message === b[index]);
}

interface CreatableListProps extends PropsWithChildren {
	readonly field: AnyFieldApi;
	/** Id of the text input, for the label in `children` to name it. */
	readonly inputId: string;
	readonly max: number;
	readonly placeholder: string;
}
