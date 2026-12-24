import { Button, Description } from "@heroui/react";
import clsx from "clsx";
import { type PropsWithChildren, type ReactElement, type ReactNode, useId } from "react";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { INACTIVE_LABEL } from "@/modules/dashboard/inactive-list.tsx";

/**
 * The stored entries of an `EntryList` that a guild without Premium does not get, under a label saying so: an
 * `InactiveEntryRow` each. Nothing renders without any.
 */
export function InactiveEntryList({ children }: { readonly children: readonly ReactElement[] }) {
	const labelId = useId();

	if (!children.length) {
		return null;
	}

	return (
		<div className="flex flex-col gap-1.5">
			<Description id={labelId}>{INACTIVE_LABEL}</Description>

			<ul aria-labelledby={labelId} className="flex flex-col gap-3 max-sm:gap-0 max-sm:divide-y max-sm:divide-border">
				{children}
			</ul>
		</div>
	);
}

/**
 * An entry of an `InactiveEntryList`, on the lines of an `EntryRow`: its value and what it applies to, muted and not
 * editable, and the button that removes it.
 */
export function InactiveEntryRow({ children, onRemove, removeLabel, value, valueClassName }: InactiveEntryRowProps) {
	return (
		<li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 text-muted max-sm:py-4 max-sm:first:pt-0 max-sm:last:pb-0 sm:flex">
			<div className={clsx("flex min-h-9 min-w-0 items-center text-sm sm:shrink-0", valueClassName)}>{value}</div>

			<div className="col-span-2 row-start-2 flex min-h-9 min-w-0 items-center sm:flex-1">{children}</div>

			<Button
				aria-label={removeLabel}
				className="col-start-2 row-start-1 shrink-0 text-muted hover:text-danger"
				isIconOnly
				onPress={onRemove}
				variant="ghost"
			>
				<TrashBin />
			</Button>
		</li>
	);
}

interface InactiveEntryRowProps extends PropsWithChildren {
	onRemove(): void;
	readonly removeLabel: string;
	/** What the entry is for, e.g. its level, as text. */
	readonly value: ReactNode;
	/** The width of the `EntryRow`s' values from `sm` up, so the rows' targets start on one line with theirs. */
	readonly valueClassName: string;
}
