import { Skeleton } from "@heroui/react";

const SKELETON_GUILDS = 10;

/** The list while its servers load: the search box and two rows of icons. */
export function GuildSearchListSkeleton() {
	return (
		<>
			<div className="mt-12 flex items-center gap-4">
				<Skeleton className="h-10.5 w-72 rounded-field sm:h-9.5 md:w-96" />
				<Skeleton className="size-10 rounded-3xl md:size-9" />
			</div>

			<div className="my-7 flex max-w-2xl flex-wrap justify-center gap-12">
				{Array.from({ length: SKELETON_GUILDS }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="size-20 rounded-2xl" key={index} />
				))}
			</div>
		</>
	);
}
