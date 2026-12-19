import { Chip } from "@heroui/react";
import clsx from "clsx";
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import { formatLastSeen, formatPing, formatUptime, type Shard, shardHealth } from "@/modules/status/shard-status.ts";

export function ShardDisplay({ highlight, shard }: ShardDisplayProps) {
	const health = shardHealth(shard);
	const { dot, label, text } = SHARD_HEALTH[health];
	const ping = formatPing(shard);
	// The state is in words too, never in the dot's colour alone
	const detail = health === "offline" ? label : (ping ?? "—");

	return (
		<ResponsiveTooltip content={<ShardDetails shard={shard} />}>
			<span
				className={clsx(
					"flex h-19 w-full flex-col items-start justify-between rounded-2xl p-3 transition-[scale,background-color]",
					highlight ? "z-10 scale-110 bg-brand-yellow text-navy shadow-lg" : "bg-surface hover:bg-surface-secondary",
				)}
			>
				<span className="flex w-full items-center justify-between font-display text-3xl leading-none font-black italic">
					<span className="sr-only">Shard </span>
					{shard.shardId}
					<span className={clsx("size-2.5 shrink-0 rounded-full ring-1 ring-foreground/40", dot)} />
				</span>
				{health === "offline" ? null : <span className="sr-only">{ping ? label : `${label}, no ping yet`}</span>}
				<span className={clsx("text-sm leading-none font-semibold tabular-nums", highlight ? "text-navy" : text)}>
					{detail}
				</span>
			</span>
		</ResponsiveTooltip>
	);
}

function ShardDetails({ shard }: { readonly shard: Shard }) {
	const { color, label } = SHARD_HEALTH[shardHealth(shard)];

	return (
		<div className="flex min-w-40 flex-col gap-2 p-1">
			<div className="flex items-center justify-between gap-4 font-bold">
				Shard {shard.shardId}
				<Chip color={color} size="sm" variant="soft">
					{label}
				</Chip>
			</div>

			{shard.online ? (
				<dl className="grid grid-cols-2 gap-x-4 gap-y-1 *:even:text-right *:even:text-foreground *:even:tabular-nums">
					<dt>Servers</dt>
					<dd>{shard.guilds.toLocaleString("en")}</dd>
					<dt>Members</dt>
					<dd>{shard.members.toLocaleString("en")}</dd>
					<dt>Ping</dt>
					<dd>{formatPing(shard) ?? "—"}</dd>
					<dt>Uptime</dt>
					<dd>{formatUptime(shard)}</dd>
				</dl>
			) : (
				// Only on screen once opened, in the browser: its clock is the one to count from
				<p>{formatLastSeen(shard) ?? "Not seen yet"}</p>
			)}
		</div>
	);
}

interface ShardDisplayProps {
	readonly highlight: boolean;
	readonly shard: Shard;
}
