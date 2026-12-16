import { Button, Card, Chip, SearchField } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ExternalLink } from "@/components/external-link.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { userGuildsQueryOptions } from "@/modules/session/api.ts";
import { getShardIdForGuildId } from "@/modules/status/get-shard-id-for-guild-id.ts";
import { formatPing, type Shard, SHARD_HEALTH, type ShardHealth, shardHealth } from "@/modules/status/shard-status.ts";
import { SUPPORT_SERVER_INVITE } from "@/shared-links.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { prettySeconds } from "@/utils/pretty-seconds.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const SERVER_ID_HELP = "https://support.discord.com/hc/en-us/articles/206346498";

const HEALTH_DESCRIPTIONS = {
	offline:
		"Lurkr is offline in this server right now. It comes back on its own once the shard reconnects: nothing needs changing on your side.",
	online: "Lurkr is online and responding normally in this server.",
	slow: "Lurkr is online in this server, but responding slower than usual.",
} as const satisfies Record<ShardHealth, string>;

export function ServerLookup({ guildId, onTermChange, shards, term }: ServerLookupProps) {
	// Only the browser asks, once the page is up: the status never waits for Discord's answer
	const { data: guilds } = useQuery(userGuildsQueryOptions());
	const lurkrGuilds = guilds?.filter((guild) => guild.botIn);

	const shard = guildId ? shards[getShardIdForGuildId(guildId, shards.length)] : undefined;
	const guildName = guildId ? lurkrGuilds?.find((guild) => guild.id === guildId)?.name : undefined;
	const isInvalid = term !== "" && !guildId;

	return (
		<Card className="w-full gap-4 p-6">
			<div className="flex flex-col gap-1">
				<h2 className="text-lg font-bold">Check your server</h2>
				<p className="text-pretty text-muted">
					Each server is handled by one shard.{" "}
					{lurkrGuilds?.length ? "Pick a server or enter its ID" : "Enter a server ID"} to see the one yours is on.
				</p>
			</div>

			{lurkrGuilds?.length ? (
				<ul aria-label="Your servers" className="-m-1 flex max-h-33 flex-wrap gap-2 overflow-y-auto p-1">
					{lurkrGuilds.map((guild) => {
						const guildShard = shards[getShardIdForGuildId(guild.id, shards.length)];
						const selected = guild.id === guildId;

						return (
							<li className="max-w-full" key={guild.id}>
								<Button
									aria-pressed={selected}
									className="max-w-full"
									onPress={() => onTermChange(selected ? "" : guild.id)}
									size="sm"
									variant={selected ? "primary" : "secondary"}
								>
									<ImageWithFallback
										alt=""
										className="size-5 shrink-0 rounded-full"
										height={20}
										src={guildIcon(guild.id, guild.icon, { size: 32 })}
										width={20}
									/>
									<span className="truncate">{guild.name}</span>
									{guildShard ? <HealthDot health={shardHealth(guildShard)} /> : null}
								</Button>
							</li>
						);
					})}
				</ul>
			) : null}

			<div className="flex flex-col gap-1.5">
				<SearchField
					aria-label="Server ID"
					className="w-full sm:max-w-sm"
					isInvalid={isInvalid}
					onChange={onTermChange}
					value={term}
				>
					<SearchField.Group>
						<SearchField.SearchIcon />
						<SearchField.Input
							className="[&::-webkit-search-cancel-button]:appearance-none"
							inputMode="numeric"
							placeholder="Enter a server ID…"
						/>
						<SearchField.ClearButton isDisabled={term === ""} />
					</SearchField.Group>
				</SearchField>

				<p className={clsx("text-sm", isInvalid ? "text-danger-soft-foreground" : "text-muted")}>
					{isInvalid ? "A server ID is 17 to 19 digits. " : null}
					<ExternalLink className="underline underline-offset-2 hover:text-foreground" href={SERVER_ID_HELP}>
						Where do I find my server ID?
					</ExternalLink>
				</p>
			</div>

			{shard ? <LookupResult guildName={guildName} shard={shard} /> : null}
		</Card>
	);
}

function LookupResult({ guildName, shard }: { readonly guildName: string | undefined; readonly shard: Shard }) {
	const health = shardHealth(shard);
	const { color, label } = SHARD_HEALTH[health];

	return (
		<div aria-live="polite" className="flex flex-col gap-3 rounded-xl bg-surface-secondary p-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="min-w-0 font-bold break-words">
					{guildName ?? "This server"} is on shard {shard.shardId}
				</p>
				<Chip color={color} variant="soft">
					{label}
				</Chip>
			</div>

			<p className="text-pretty text-muted">{HEALTH_DESCRIPTIONS[health]}</p>

			{shard.online ? (
				<dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
					<Detail label="Ping" value={formatPing(shard) ?? "—"} />
					<Detail label="Uptime" value={prettySeconds(Math.trunc(shard.uptime / 1_000))} />
					<Detail label="Servers on this shard" value={shard.guilds.toLocaleString("en")} />
				</dl>
			) : shard.updatedAt ? (
				// A result only shows once hydrated, so the clock is the reader's
				<p className="text-sm text-muted">Last seen {dateToRelativeTimeAgo(new Date(shard.updatedAt), "en")}.</p>
			) : null}

			{shard.online ? (
				<p className="text-sm text-muted">
					Lurkr not responding anyway? Check its permissions in the server, or ask in the{" "}
					<ExternalLink className="underline underline-offset-2 hover:text-foreground" href={SUPPORT_SERVER_INVITE}>
						support server
					</ExternalLink>
					.
				</p>
			) : null}
		</div>
	);
}

function Detail({ label, value }: { readonly label: string; readonly value: string }) {
	return (
		<div className="flex gap-1.5">
			<dt className="text-muted">{label}</dt>
			<dd className="font-medium tabular-nums">{value}</dd>
		</div>
	);
}

function HealthDot({ health }: { readonly health: ShardHealth }) {
	const { dot, label } = SHARD_HEALTH[health];

	return (
		<>
			<span aria-hidden className={clsx("size-2 shrink-0 rounded-full ring-2 ring-background", dot)} />
			<span className="sr-only">{label}</span>
		</>
	);
}

interface ServerLookupProps {
	/** The server looked up: `term`, when it is a server ID. */
	readonly guildId: Snowflake | null;
	readonly onTermChange: (term: string) => void;
	readonly shards: readonly Shard[];
	readonly term: string;
}
