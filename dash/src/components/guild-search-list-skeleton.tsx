import { Skeleton } from "@heroui/react";

const SKELETON_GUILDS = 10;

/** The list while its servers load: the search box and two rows of icons. */
export function GuildSearchListSkeleton() {
	return (
		<>
			<div className="flex items-center gap-4">
				<Skeleton className="h-10.5 w-72 rounded-field sm:h-9.5 md:w-96" />
				<Skeleton className="size-10 rounded-3xl md:size-9" />
			</div>

			<div className="mt-7 flex max-w-2xl flex-wrap justify-center gap-12">
				{Array.from({ length: SKELETON_GUILDS }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<div className="flex w-20 flex-col gap-2" key={index}>
						<Skeleton className="size-20 rounded-2xl" />
						{/* A touch screen has the server's name under its icon, of up to two lines mostly */}
						<Skeleton className="hidden h-8 rounded-lg any-pointer-coarse:block" />
					</div>
				))}
			</div>
		</>
	);
}
