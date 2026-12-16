import { Skeleton } from "@heroui/react";

export const ITEM_STATUS_CLASS_NAME = "flex w-full items-center gap-4 sm:w-auto sm:min-w-80";

export function ItemStatusSkeleton() {
	return (
		<div className={ITEM_STATUS_CLASS_NAME}>
			<Skeleton className="size-9 shrink-0 rounded-xl" />
			<Skeleton className="h-4 w-44 rounded-lg" />
		</div>
	);
}
