import { CloseButton, InputGroup, Tag, TagGroup } from "@heroui/react";
import { type KeyboardEvent, type PropsWithChildren, useState } from "react";

/** A list of entries the user types in: Enter or Tab adds what was typed, and it is submitted as a JSON array. */
export function CreatableList({ children, defaultValues, inputId, max, placeholder, settingId }: CreatableListProps) {
	const [inputValue, setInputValue] = useState("");
	const [values, setValues] = useState<readonly string[]>(defaultValues);

	const labelId = `${inputId}-label`;

	// As before, `max` only applies to removals: nothing stops more entries from being added, which fails on save,
	// and a removal that still leaves too many is ignored.
	function remove(newValues: readonly string[]) {
		if (newValues.length > max) return;

		setValues(newValues);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (inputValue) {
			if (event.key === "Enter" || event.key === "Tab") {
				setValues([...new Set([...values, inputValue])]);
				setInputValue("");
				event.preventDefault();
			}
		} else if (event.key === "Backspace" || event.key === "Delete") {
			remove(values.slice(0, -1));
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

				<InputGroup className="w-full max-w-3xl flex-wrap" isInvalid={values.length > max} variant="secondary">
					{values.length ? (
						<TagGroup
							aria-labelledby={labelId}
							className="max-w-full py-2 ps-3"
							onRemove={(keys) => remove(values.filter((value) => !keys.has(value)))}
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
						id={inputId}
						onBlur={() => setInputValue("")}
						onChange={(event) => setInputValue(event.target.value)}
						onKeyDown={handleKeyDown}
						placeholder={values.length ? undefined : placeholder}
						value={inputValue}
					/>

					{values.length ? (
						<CloseButton
							aria-label="Remove all"
							className="me-2 bg-transparent"
							excludeFromTabOrder
							onPress={() => remove([])}
						/>
					) : null}
				</InputGroup>
			</div>
		</>
	);
}

interface CreatableListProps extends PropsWithChildren {
	readonly defaultValues: readonly string[];
	readonly inputId: string;
	readonly max: number;
	readonly placeholder: string;
	readonly settingId: string;
}
