import { Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { monthlyProgressQueryOptions } from "@/modules/leaderboard/api.ts";
import { MessageCounts } from "@/modules/leaderboard/message-counts.tsx";

export function MyProgressPage({ entry }: MyProgressPageProps) {
	const { data } = useSuspenseQuery(monthlyProgressQueryOptions(entry));

	if (!data) {
		return (
			<div className="flex w-full flex-col gap-5 p-4 text-foreground">
				<p>You must be logged in to view your leveling progress.</p>
			</div>
		);
	}

	return (
		<MyProgressLayout>
			<MessageCounts data={data} />
		</MyProgressLayout>
	);
}

export function MyProgressPageSkeleton() {
	return (
		<MyProgressLayout>
			<Skeleton className="size-full max-h-96 rounded-2xl" />
		</MyProgressLayout>
	);
}

function MyProgressLayout({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto my-4 max-w-7xl space-y-6 px-4 text-foreground">
			<header className="space-y-2">
				<h1 className={typographyVariants({ type: "h3" }).base()}>Leveling Progress</h1>
				<p className="text-sm text-muted">
					Below you can find your leveling progress in the [imagine a server name] server.
				</p>
			</header>

			<div className="mx-auto h-64 w-full">
				<p className="mb-2 text-sm text-muted">Number of messages that qualified for experience points each day.</p>

				{children}
			</div>
		</div>
	);
}

interface MyProgressPageProps {
	/** The guild's id or its vanity. */
	readonly entry: string;
}
