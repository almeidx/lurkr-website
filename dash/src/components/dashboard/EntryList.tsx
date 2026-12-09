import { Button, Description } from "@heroui/react";
import clsx from "clsx";
import type { PropsWithChildren, ReactElement, ReactNode } from "react";
import Plus from "~icons/gravity-ui/plus";
import TrashBin from "~icons/gravity-ui/trash-bin";

/**
 * Entries that are each a value and what it applies to, such as a level and its roles: an `EntryRow` each, edited in
 * place, then the button that adds an empty one and how many of `max` there are.
 */
export function EntryList({ addLabel, children, emptyText, max, onAdd, premiumMax, unit, used }: EntryListProps) {
	return (
		<div className="flex flex-col gap-3">
			{children.length ? (
				<ul className="flex flex-col gap-3 max-sm:gap-0 max-sm:divide-y max-sm:divide-border">{children}</ul>
			) : (
				<p className="text-sm text-muted">{emptyText}</p>
			)}

			<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
				<Button isDisabled={used >= max} onPress={onAdd} variant="secondary">
					<Plus />
					{addLabel}
				</Button>

				<Description>
					{used} of {max} {unit}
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
export function EntryRow({ children, errors, extras, onRemove, removeLabel, value, valueClassName }: EntryRowProps) {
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

			<div className="flex flex-col gap-1 empty:hidden">{errors}</div>
		</li>
	);
}

interface EntryListProps {
	/** An `EntryRow` per entry. */
	readonly children: readonly ReactElement[];
	readonly addLabel: string;
	readonly emptyText: string;
	/** How many entries there can be. */
	readonly max: number;
	onAdd(): void;
	/** The limit of a premium server, for a server that isn't one. */
	readonly premiumMax?: number | undefined;
	/** What `used` and `max` count, e.g. `"role rewards"`. */
	readonly unit: string;
	/** How many entries count towards `max`, which can be more than are listed here. */
	readonly used: number;
}

interface EntryRowProps extends PropsWithChildren {
	/** The `FieldError`s of the row's fields. */
	readonly errors: ReactNode;
	/** Controls after what the value applies to, such as a switch. */
	readonly extras?: ReactNode;
	onRemove(): void;
	readonly removeLabel: string;
	/** The control of the value the entry is for, e.g. its level. */
	readonly value: ReactNode;
	/** The width of the value from `sm` up, the same for every row, so the rows' pickers start on one line. */
	readonly valueClassName: string;
}
