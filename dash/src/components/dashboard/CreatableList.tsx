import { CloseButton, FieldError, InputGroup, Tag, TagGroup, TextField } from "@heroui/react";
import { type KeyboardEvent, type PropsWithChildren, useState } from "react";
import type { SettingField } from "@/lib/setting-field.ts";

/**
 * A list of up to `max` entries the user types in: Enter or Tab adds what was typed, and it is submitted as a JSON
 * array.
 */
export function CreatableList({ children, defaultValues, inputId, max, placeholder, settingId }: CreatableListProps) {
	const [inputValue, setInputValue] = useState("");
	const [values, setValues] = useState<readonly string[]>(defaultValues);

	const labelId = `${inputId}-label`;
	const isFull = values.length >= max;
	const excess = values.length - max;

	let error: string | null = null;
	if (excess > 0) {
		error = `At most ${max} entries can be saved: remove ${excess}.`;
	} else if (isFull && inputValue) {
		error = `At most ${max} entries: remove one to add another.`;
	}

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (inputValue) {
			if (event.key === "Enter" || event.key === "Tab") {
				if (isFull) {
					// What was typed stays in the input, under which the reason is. Tab moves on, Enter doesn't submit the form.
					if (event.key === "Enter") event.preventDefault();
					return;
				}

				setValues([...new Set([...values, inputValue])]);
				setInputValue("");
				event.preventDefault();
			}
		} else if (event.key === "Backspace" || event.key === "Delete") {
			setValues(values.slice(0, -1));
		} else if (event.key === " ") {
			// An entry can't start with a typed space
			event.preventDefault();
		}
	}

	return (
		<>
			<input name={settingId} type="hidden" value={JSON.stringify(values)} />

			<div className="flex flex-col gap-2">
				<label htmlFor={inputId} id={labelId}>
					{children}
				</label>

				<TextField
					aria-labelledby={labelId}
					className="max-w-3xl gap-0"
					// The form reset that follows a save sets the value to this one
					defaultValue={inputValue}
					id={inputId}
					isInvalid={error !== null}
					onChange={setInputValue}
					// The error is about text that isn't submitted: it mustn't keep the browser from submitting the form
					validationBehavior="aria"
					value={inputValue}
				>
					<InputGroup className="w-full flex-wrap" isInvalid={error !== null} variant="secondary">
						{values.length ? (
							<TagGroup
								aria-labelledby={labelId}
								className="max-w-full py-2 ps-3"
								onRemove={(keys) => setValues(values.filter((value) => !keys.has(value)))}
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
							// Text that a full list refused stays, to be added once there is room for it
							onBlur={() => {
								if (!isFull) setInputValue("");
							}}
							onKeyDown={handleKeyDown}
							placeholder={values.length ? undefined : placeholder}
						/>

						{values.length ? (
							<CloseButton
								aria-label="Remove all"
								className="me-2 bg-transparent"
								excludeFromTabOrder
								onPress={() => setValues([])}
							/>
						) : null}
					</InputGroup>

					{/* A live region, for the error to be read out when it appears while the input has the focus */}
					<div aria-live="polite">
						<FieldError className="mt-1">{error}</FieldError>
					</div>
				</TextField>
			</div>
		</>
	);
}

interface CreatableListProps extends PropsWithChildren {
	readonly defaultValues: readonly string[];
	readonly inputId: string;
	readonly max: number;
	readonly placeholder: string;
	readonly settingId: SettingField;
}
