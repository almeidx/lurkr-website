import { Button, Description } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import clsx from "clsx";
import { Fragment, type PropsWithChildren, type ReactNode, useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { FieldError } from "@/components/form/field-error.tsx";

/**
 * The entries of `field` (bound with `mode="array"`), which are each a value and what it applies to, such as a level
 * and its roles: an `EntryRow` each, edited in place, then the button that adds an empty one and how many of `max`
 * there are.
 */
export function EntryList<Entry extends { readonly id: string }>({
	addLabel,
	children,
	field,
	filter,
	max,
	onAdd,
	premiumMax,
	unit,
}: EntryListProps<Entry>) {
	const [addedId, setAddedId] = useState<string | null>(null);
	const entries: Entry[] = field.state.value;

	const rows = entries.flatMap((entry, index) =>
		!filter || filter(entry) ? (
			<Fragment key={entry.id}>
				{children({
					id: entry.id,
					index,
					isNew: entry.id === addedId,
					name: `${field.name}[${index}]`,
					onRemove: field.removeValue,
				})}
			</Fragment>
		) : (
			[]
		),
	);

	function handleAdd() {
		const id = crypto.randomUUID();

		onAdd(id);
		setAddedId(id);
	}

	return (
		<div className="flex flex-col gap-3">
			{rows.length ? (
				<ul className="flex flex-col gap-3 max-sm:gap-0 max-sm:divide-y max-sm:divide-border">{rows}</ul>
			) : null}

			<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
				<Button isDisabled={entries.length >= max} onPress={handleAdd} variant="secondary">
					<Plus />
					{addLabel}
				</Button>

				<Description>
					{entries.length} of {max} {unit}
					{premiumMax ? ` (${premiumMax} with Premium)` : null}
				</Description>
			</div>
		</div>
	);
}

/**
 * An entry of an `EntryList`. On a narrow screen the value and the remove button share a line, and the rest is under
 * them.
 */
export function EntryRow({ children, extras, fields, onRemove, removeLabel, value, valueClassName }: EntryRowProps) {
	return (
		<li className="flex flex-col gap-2 max-sm:py-4 max-sm:first:pt-0 max-sm:last:pb-0">
			<div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 sm:flex">
				<div className={clsx("min-w-0 sm:shrink-0", valueClassName)}>{value}</div>

				<div className="col-span-2 row-start-2 min-w-0 sm:flex-1">{children}</div>

				{extras ? <div className="col-span-2 row-start-3 flex min-h-9 items-center">{extras}</div> : null}

				<Button
					aria-label={removeLabel}
					className="col-start-2 row-start-1 shrink-0 text-muted hover:text-danger"
					isIconOnly
					onPress={onRemove}
					variant="ghost"
				>
					<TrashBin />
				</Button>
			</div>

			<div className="flex flex-col gap-1 empty:hidden">
				{fields.map((field) => (
					<FieldError field={field} key={field.name} />
				))}
			</div>
		</li>
	);
}

/**
 * An entry of an `EntryList`, as the row it is edited in takes it. The rows are in `memo`, so that adding or removing an
 * entry leaves the ones before it alone: their other props have to be the same on every render too.
 */
export interface ListedEntry {
	readonly id: string;
	readonly index: number;
	/** Whether the entry was just added: the control of its value is then where the typing goes (`autoFocus`). */
	readonly isNew: boolean;
	/** The name of the entry's field, e.g. `xpRoleRewards[2]`. */
	readonly name: string;
	/** Removes the entry at `index`. */
	onRemove(index: number): void;
}

interface EntryListProps<Entry> {
	readonly addLabel: string;
	/** Renders the `EntryRow` of an entry. */
	children(entry: ListedEntry): ReactNode;
	/** Holds the entries, each with an `id` of its own. */
	readonly field: AnyFieldApi;
	/** Which entries are listed here, when the field holds more: they all count towards `max`. */
	filter?(entry: Entry): boolean;
	/** How many entries there can be. */
	readonly max: number;
	/** Adds an empty entry with this `id` to the field. */
	onAdd(id: string): void;
	/** The limit of a premium server, for a server that isn't one. */
	readonly premiumMax?: number | undefined;
	/** What `max` counts, e.g. `"role rewards"`. */
	readonly unit: string;
}

interface EntryRowProps extends PropsWithChildren {
	/** Controls after what the value applies to, such as a switch. */
	readonly extras?: ReactNode;
	/** The row's fields, whose errors are shown under it. */
	readonly fields: readonly AnyFieldApi[];
	onRemove(): void;
	readonly removeLabel: string;
	/** The control of the value the entry is for, e.g. its level. */
	readonly value: ReactNode;
	/** The width of the value from `sm` up, the same for every row, so the rows' pickers start on one line. */
	readonly valueClassName: string;
}
