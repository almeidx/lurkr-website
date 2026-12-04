import {
	Autocomplete,
	EmptyState,
	Header,
	type Key,
	ListBox,
	ListLayout,
	SearchField,
	Tag,
	TagGroup,
	useFilter,
	Virtualizer,
} from "@heroui/react";
import { type PropsWithChildren, type ReactNode, useState } from "react";

/** A searchable list to pick up to `max` options from, which shows the picked ones as removable tags. */
export function MultiSelect<Option extends BaseOption>({
	"aria-label": ariaLabel,
	children,
	defaultValues,
	disabled,
	icon,
	inputId,
	max,
	noun,
	onChange,
	placeholder,
	required,
	sections,
	settingId,
}: MultiSelectProps<Option>) {
	const [values, setValues] = useState<readonly Option[]>(defaultValues);
	const [search, setSearch] = useState("");
	// The options are only needed in the list, and a page can have a picker of the same hundreds of them per row.
	const [hasOpened, setHasOpened] = useState(false);
	const { contains } = useFilter({ sensitivity: "base" });

	const ids = values.map(({ id }) => id);
	const isFull = values.length >= max;

	function select(newValues: readonly Option[]) {
		if (newValues.length > max) return;

		setValues(newValues);
		onChange?.(newValues);
	}

	function handleChange(keys: Key[]) {
		const options = sections.flatMap(({ items }) => items);
		const added = keys.filter((key) => !ids.includes(key as string));

		setSearch("");
		// The list reports the selection in its own order: the values are submitted in the order they were picked in.
		select([
			...values.filter(({ id }) => keys.includes(id)),
			...added.flatMap((key) => options.find(({ id }) => id === key) ?? []),
		]);
	}

	function renderOption(option: Option) {
		return (
			<ListBox.Item
				id={option.id}
				isDisabled={isFull && !ids.includes(option.id)}
				key={option.id}
				textValue={option.name}
			>
				{icon(option)}
				<span className="min-w-0 wrap-break-word">{option.name}</span>
				<ListBox.ItemIndicator />
			</ListBox.Item>
		);
	}

	return (
		<>
			<input name={settingId} type="hidden" value={ids.join(",")} />

			<Autocomplete
				allowsEmptyCollection
				aria-label={ariaLabel}
				className="relative max-w-3xl min-w-64 gap-2"
				// The form reset that follows a save sets the value to this one
				defaultValue={ids}
				id={inputId}
				isDisabled={disabled}
				onChange={handleChange}
				onOpenChange={() => {
					setHasOpened(true);
					setSearch("");
				}}
				selectionMode="multiple"
				value={ids}
				variant="secondary"
			>
				{children}

				<Autocomplete.Trigger>
					<Autocomplete.Value className="min-w-0">
						{() =>
							values.length ? (
								<TagGroup
									aria-label={`Selected ${noun}`}
									onRemove={disabled ? undefined : (keys) => select(values.filter(({ id }) => !keys.has(id)))}
									size="sm"
									variant="surface"
								>
									<TagGroup.List>
										{values.map((value) => (
											<Tag className="max-w-full" id={value.id} key={value.id} textValue={value.name}>
												{icon(value)}
												<span className="truncate">{value.name}</span>
												<Tag.RemoveButton aria-label="Remove" />
											</Tag>
										))}
									</TagGroup.List>
								</TagGroup>
							) : (
								placeholder
							)
						}
					</Autocomplete.Value>
					<Autocomplete.ClearButton />
					<Autocomplete.Indicator />
				</Autocomplete.Trigger>

				{/* The hidden select of `Autocomplete` can't require a value: it has no options before the list was opened,
				    and none at all for more than 300 of them. The browser reports this input instead, as it did before. */}
				{required && !disabled && !values.length ? (
					<input
						aria-hidden
						className="pointer-events-none absolute inset-x-0 bottom-0 opacity-0"
						onChange={() => {}}
						onFocus={() => document.querySelector<HTMLElement>(`[id="${inputId}"]`)?.focus()}
						required
						tabIndex={-1}
						value=""
					/>
				) : null}

				<Autocomplete.Popover>
					<Autocomplete.Filter
						// The id is searchable too, as it was before
						filter={(textValue, inputValue, node) => contains(`${textValue} ${node.key}`, inputValue.trim())}
						inputValue={search}
						onInputChange={setSearch}
					>
						{/* oxlint-disable-next-line jsx-a11y/no-autofocus -- the list was just opened to be searched, as in HeroUI's examples */}
						<SearchField aria-label={`Search ${noun}`} autoFocus variant="secondary">
							<SearchField.Group>
								<SearchField.SearchIcon />
								<SearchField.Input placeholder="Search…" />
								<SearchField.ClearButton />
							</SearchField.Group>
						</SearchField>

						<Virtualizer layout={ListLayout} layoutOptions={{ estimatedHeadingHeight: 26, estimatedRowHeight: 36 }}>
							<ListBox renderEmptyState={() => <EmptyState>No options</EmptyState>}>
								{hasOpened
									? sections.map(({ items, name }, index) =>
											name === null ? (
												items.map(renderOption)
											) : (
												// oxlint-disable-next-line react/no-array-index-key -- two categories can have the same name
												<ListBox.Section key={`${name}-${index}`}>
													<Header>{name}</Header>
													{items.map(renderOption)}
												</ListBox.Section>
											),
										)
									: null}
							</ListBox>
						</Virtualizer>
					</Autocomplete.Filter>
				</Autocomplete.Popover>
			</Autocomplete>
		</>
	);
}

interface BaseOption {
	readonly id: string;
	readonly name: string;
}

export interface MultiSelectProps<Option extends BaseOption> extends PropsWithChildren {
	/** Names the picker, for when the children have no label for it. */
	readonly "aria-label"?: string;
	readonly defaultValues: readonly Option[];
	readonly disabled?: boolean;
	/** Shown before the name of an option, in the list and in its tag. */
	icon(option: Option): ReactNode;
	/** Id of the button that opens the list, for a `<label>` to point to. */
	readonly inputId: string;
	readonly max: number;
	/** What is being picked, in the plural, e.g. `"roles"`. */
	readonly noun: string;
	onChange?(newValues: readonly Option[]): void;
	readonly placeholder: string;
	readonly required?: boolean;
	/** The options, under the name of their group if they have one. */
	readonly sections: readonly { readonly items: readonly Option[]; readonly name: string | null }[];
	/** Form field to submit the selected ids in, comma-separated. Without it, they aren't submitted. */
	readonly settingId?: string;
}
