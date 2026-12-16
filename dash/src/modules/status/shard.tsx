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
		<ResponsiveTooltip
			aria-label={`Shard ${shard.shardId}: ${health === "offline" ? label : `${label}, ${ping ?? "no ping yet"}`}`}
			content={<ShardDetails shard={shard} />}
		>
			<span
				className={clsx(
					"flex h-14 w-full flex-col items-center justify-center rounded-lg border bg-surface transition-colors",
					highlight ? "border-accent ring-2 ring-accent" : "border-border hover:bg-surface-secondary",
				)}
			>
				<span className={clsx("flex items-center gap-1.5 leading-tight font-bold", highlight && "text-accent")}>
					<span className={clsx("size-2 shrink-0 rounded-full", dot)} />
					{shard.shardId}
				</span>
				<span className={clsx("text-xs leading-tight tabular-nums", text)}>{detail}</span>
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
