import { useSuspenseQuery } from "@tanstack/react-query";
import { monthlyProgressQueryOptions } from "@/modules/leaderboard/api.ts";
import { MessageCounts } from "@/modules/leaderboard/message-counts.tsx";
import { MyProgressFrame } from "@/modules/leaderboard/my-progress-page-skeleton.tsx";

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
		<MyProgressFrame
			description={`Below you can find your leveling progress in ${data.guildName ? `the ${data.guildName}` : "this"} server.`}
		>
			<MessageCounts data={data.days} />
		</MyProgressFrame>
	);
}

interface MyProgressPageProps {
	/** The guild's id or its vanity. */
	readonly entry: string;
}
