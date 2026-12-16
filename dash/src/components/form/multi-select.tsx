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
import type { AnyFieldApi } from "@tanstack/react-form";
import { type PropsWithChildren, type ReactNode, useState } from "react";
import { fieldAria } from "@/components/form/field-error.tsx";
import { reconcileSelection } from "@/components/form/reconcile-selection.ts";

/** A searchable list to pick up to `max` options from, which shows the picked ones as removable tags. */
export function MultiSelect<Option extends BaseOption>({
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	"aria-label": ariaLabel,
	children,
	disabled,
	icon,
	inputId,
	max,
	noun,
	onBlur,
	onChange,
	placeholder,
	sections,
	value,
}: MultiSelectProps<Option>) {
	const [search, setSearch] = useState("");
	// The options are only needed in the list, and a page can have a picker of the same hundreds of them per row.
	const [hasOpened, setHasOpened] = useState(false);
	const { contains } = useFilter({ sensitivity: "base" });

	const options = sections.flatMap(({ items }) => items);
	// The ids of options that no longer exist, such as a deleted channel, aren't shown, and the next change drops them
	const values = value.flatMap((id) => options.find((option) => option.id === id) ?? []);
	const ids = values.map(({ id }) => id);
	// A picker of one value is never full: a pick replaces its value
	const isFull = max > 1 && values.length >= max;

	function select(newValues: readonly Option[]) {
		onChange(newValues.map(({ id }) => id));
	}

	function handleChange(keys: Key[]) {
		const newValues = reconcileSelection(values, keys, options, max);

		setSearch("");

		if (newValues !== values) {
			select(newValues);
		}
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
		<Autocomplete
			allowsEmptyCollection
			aria-describedby={ariaDescribedBy}
			aria-label={ariaLabel}
			className="max-w-3xl min-w-52 gap-2 sm:min-w-64"
			id={inputId}
			isDisabled={disabled}
			isInvalid={ariaInvalid}
			onBlur={onBlur}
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
	);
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

interface BaseOption {
	readonly id: string;
	readonly name: string;
}

/** The props of a picker of a kind of option, such as `ChannelSelector`. */
export interface SelectorProps extends PropsWithChildren {
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	/** Names the picker, for when the children have no label for it. */
	readonly "aria-label"?: string;
	readonly disabled?: boolean;
	/** Id of the button that opens the list, for a `<label>` to point to. */
	readonly inputId: string;
	readonly max: number;
	onBlur?(): void;
	/** Called with the ids of the picked options, in the order they were picked in. */
	onChange(value: string[]): void;
	/** The ids of the picked options. */
	readonly value: readonly string[];
}

interface MultiSelectProps<Option extends BaseOption> extends SelectorProps {
	/** Shown before the name of an option, in the list and in its tag. */
	icon(option: Option): ReactNode;
	/** What is being picked, in the plural, e.g. `"roles"`. */
	readonly noun: string;
	readonly placeholder: string;
	/** The options, under the name of their group if they have one. */
	readonly sections: readonly { readonly items: readonly Option[]; readonly name: string | null }[];
}
