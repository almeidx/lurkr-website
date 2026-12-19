import { Button, Card, Chip, SearchField } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useQuery } from "@tanstack/react-query";
import { useHydrated, useLocation, useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import { ExternalLink } from "@/components/external-link.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import { userGuildsQueryOptions } from "@/modules/session/api.ts";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import {
	formatLastSeen,
	formatPing,
	formatUptime,
	type Shard,
	type ShardHealth,
	shardHealth,
	shardOfGuild,
} from "@/modules/status/shard-status.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

const SERVER_ID_HELP = "https://support.discord.com/hc/en-us/articles/206346498";

/**
 * The server looked up, kept in the URL's hash so a link to the page can carry it (`/status#<server id>`). A search
 * param would not do: the router reads a number that long as a float, and loses its last digits. The server never
 * sees a hash, so it is read once hydrated.
 */
export function useServerLookup() {
	const navigate = useNavigate();
	const hydrated = useHydrated();
	const hash = useLocation({ select: (location) => location.hash });
	const [typed, setTyped] = useState<string | null>(null);
	const [seenHash, setSeenHash] = useState(hash);

	// A link opened while the page is up changes the hash without loading the page again: it replaces what was typed.
	// The hash this hook writes is what was typed, so it changes nothing.
	if (hash !== seenHash) {
		setSeenHash(hash);
		if (isSnowflake(hash) && hash !== typed) {
			setTyped(null);
		}
	}

	const term = typed ?? (hydrated && isSnowflake(hash) ? hash : "");

	function setTerm(value: string) {
		const next = value.trim();
		setTyped(next);

		const nextHash = isSnowflake(next) ? next : "";
		if (nextHash !== hash) {
			void navigate({ hash: nextHash, hashScrollIntoView: false, replace: true, resetScroll: false, to: "." });
		}
	}

	return { guildId: isSnowflake(term) ? term : null, setTerm, term };
}

export function ServerLookup({ lookup: { guildId, setTerm, term }, shards }: ServerLookupProps) {
	// Only the browser asks, once the page is up: the status never waits for Discord's answer
	const { data: guilds } = useQuery(userGuildsQueryOptions());
	const lurkrGuilds = guilds?.filter((guild) => guild.botIn);

	const shard = guildId ? shardOfGuild(shards, guildId) : undefined;
	const guildName = guildId ? lurkrGuilds?.find((guild) => guild.id === guildId)?.name : undefined;
	const isInvalid = term !== "" && !guildId;

	return (
		<Card className="w-full gap-4 p-6">
			<div className="flex flex-col gap-1">
				<h2 className={typographyVariants({ type: "h2" }).base()}>Check your server</h2>
				<p className="text-pretty text-muted">
					Each server is handled by one shard.{" "}
					{lurkrGuilds?.length ? "Pick a server or enter its ID" : "Enter a server ID"} to see the one yours is on.
				</p>
			</div>

			{lurkrGuilds?.length ? (
				<ul aria-label="Your servers" className="-m-1 flex max-h-33 flex-wrap gap-2 overflow-y-auto p-1">
					{lurkrGuilds.map((guild) => {
						const guildShard = shardOfGuild(shards, guild.id);
						const selected = guild.id === guildId;

						return (
							<li className="max-w-full" key={guild.id}>
								<Button
									aria-pressed={selected}
									className="max-w-full"
									onPress={() => setTerm(selected ? "" : guild.id)}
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
					onChange={setTerm}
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
	const { color, inServer, label } = SHARD_HEALTH[shardHealth(shard)];
	// A result only shows once hydrated, so the clock is the reader's
	const lastSeen = shard.online ? null : formatLastSeen(shard);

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

			<p className="text-pretty text-muted">{inServer}</p>

			{shard.online ? (
				<dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
					<Detail label="Ping" value={formatPing(shard) ?? "—"} />
					<Detail label="Uptime" value={formatUptime(shard)} />
					<Detail label="Servers on this shard" value={shard.guilds.toLocaleString("en")} />
				</dl>
			) : lastSeen ? (
				<p className="text-sm text-muted">{lastSeen}.</p>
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
			<span aria-hidden className={clsx("size-2.5 shrink-0 rounded-full ring-1 ring-foreground/40", dot)} />
			<span className="sr-only">{label}</span>
		</>
	);
}

interface ServerLookupProps {
	readonly lookup: ReturnType<typeof useServerLookup>;
	readonly shards: readonly Shard[];
}
