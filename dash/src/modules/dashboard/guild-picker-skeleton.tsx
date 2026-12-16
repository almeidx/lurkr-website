import { Skeleton } from "@heroui/react";
import { selectVariants } from "@heroui/styles";
import clsx from "clsx";
import ChevronDown from "~icons/gravity-ui/chevron-down";

// The server picker opens a menu of links, so it is a dropdown, but it has to read like the other pickers: its
// trigger takes the styles of a select's.
export const picker = selectVariants();

export function triggerClassName(className: string | undefined) {
	return picker.trigger({ className: clsx("w-full items-center gap-3", className) });
}

/** The picker while the current server loads. */
export function GuildPickerSkeleton({ className }: { readonly className?: string }) {
	return (
		<div className={triggerClassName(className)}>
			<Skeleton className="size-9 shrink-0 rounded-xl" />
			<Skeleton className="h-4 flex-1 rounded-lg" />
			<ChevronDown aria-hidden className={picker.indicator({ className: "size-4" })} />
		</div>
	);
}
