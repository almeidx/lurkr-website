import { Card, Chip } from "@heroui/react";
import clsx from "clsx";
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";
import { prettySeconds } from "@/utils/pretty-seconds.ts";

export function ShardDisplay({ guilds, members, ping, shardId, uptime, highlight }: ShardDisplayProps) {
	const isHighPing = ping > 200;

	return (
		<ResponsiveTooltip
			aria-label={`Shard ${shardId} details`}
			content={
				<div className="p-1">
					<div className="flex items-center gap-2 font-bold">
						<div className={clsx("size-2 rounded-full", isHighPing ? "bg-warning" : "bg-success")} />
						Shard {shardId}
					</div>
					<div className="mt-2 grid grid-cols-2 items-center gap-x-4 gap-y-1">
						<span>Guilds:</span>
						<span className="text-right text-foreground">{guilds.toLocaleString()}</span>
						<span>Members:</span>
						<span className="text-right text-foreground">{members.toLocaleString()}</span>
						<span>Ping:</span>
						<Chip className="justify-self-end" color={isHighPing ? "warning" : "success"} size="sm" variant="soft">
							{ping}ms
						</Chip>
						<span>Uptime:</span>
						<span className="text-right text-foreground">{prettySeconds(Math.trunc(uptime / 1_000))}</span>
					</div>
				</div>
			}
			delay={100}
		>
			<Card
				className={clsx(
					"size-14 cursor-default items-center justify-center rounded-2xl p-0 transition-all duration-300",
					highlight
						? "scale-105 border-2 border-accent shadow-lg shadow-accent/20"
						: "hover:-translate-y-1 hover:bg-surface-secondary hover:shadow-lg hover:shadow-black/50",
				)}
			>
				<div
					className={clsx("absolute inset-0 rounded-2xl opacity-20 blur-md", isHighPing ? "bg-warning" : "bg-success")}
				/>

				<div
					className={clsx(
						"absolute top-1.5 right-1.5 size-2 rounded-full shadow-sm",
						isHighPing ? "bg-warning shadow-warning/50" : "bg-success shadow-success/50",
						highlight && "animate-pulse",
					)}
				/>

				<span className={clsx("text-xl font-bold", highlight && "text-accent")}>{shardId}</span>
			</Card>
		</ResponsiveTooltip>
	);
}

type ShardDisplayProps = Shard & {
	readonly highlight: boolean;
};

export interface Shard {
	readonly guilds: number;
	readonly members: number;
	readonly ping: number;
	readonly shardId: number;
	readonly uptime: number;
}
