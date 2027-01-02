import { Skeleton } from "@heroui/react";

/** A `Table` while its rows load: its header and two rows. */
export function TableSkeleton() {
	return (
		<div aria-busy className="flex flex-col gap-1.5">
			<Skeleton className="h-9 w-full rounded-2xl" />
			<Skeleton className="h-13.25 w-full rounded-2xl" />
			<Skeleton className="h-13.25 w-full rounded-2xl" />
		</div>
	);
}
