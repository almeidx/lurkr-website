import { SearchField } from "@heroui/react";
import type { KeyboardEvent } from "react";

const IME_KEY_CODE = 229;

// The search field of a picker. It keeps the focus while the arrow keys move through the list it filters.
export function PickerSearch({
	activeId,
	label,
	listId,
	onKeyDown,
	onQueryChange,
	query,
	shouldFocus,
}: PickerSearchProps) {
	return (
		<SearchField
			aria-label={label}
			// oxlint-disable-next-line jsx-a11y/no-autofocus -- the picker was just opened to search in it
			autoFocus={shouldFocus}
			fullWidth
			onChange={onQueryChange}
			value={query}
			variant="secondary"
		>
			<SearchField.Group>
				<SearchField.SearchIcon />
				<SearchField.Input
					aria-activedescendant={activeId}
					aria-autocomplete="list"
					aria-controls={listId}
					aria-expanded={listId !== undefined}
					autoComplete="off"
					onKeyDown={(event) => {
						// The Enter that confirms what an input method composed is not for the list. Some browsers mark
						// that key as composing: Safari, which has ended the composition by then, only by this code.
						if (!event.nativeEvent.isComposing && event.keyCode !== IME_KEY_CODE) onKeyDown(event);
					}}
					placeholder={label}
					// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- it is an `<input>`: the role adds that it has a list
					role="combobox"
				/>
				<SearchField.ClearButton />
			</SearchField.Group>
		</SearchField>
	);
}

interface PickerSearchProps {
	readonly activeId: string | undefined;
	readonly label: string;
	// Of the list that is searched, when there is one: none when nothing matches
	readonly listId: string | undefined;
	readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
	readonly onQueryChange: (query: string) => void;
	readonly query: string;
	// Not after a touch, where the focus brings up the on-screen keyboard, over the picker a finger just opened
	readonly shouldFocus: boolean;
}
