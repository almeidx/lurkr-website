import { Button, Card, Chip, SearchField } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useHydrated, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import { ExternalLink } from "@/components/external-link.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import type { UserGuild } from "@/modules/session/api-types.ts";
import { currentUserQueryOptions, userGuildsQueryOptions } from "@/modules/session/api.ts";
import {
	initialLookupSource,
	lookedUpGuildId,
	lookupGuildId,
	settleLookupSource,
} from "@/modules/status/server-lookup-state.ts";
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
import type { Snowflake } from "@/utils/snowflake.ts";

const SERVER_ID_HELP = "https://support.discord.com/hc/en-us/articles/206346498";

/**
 * The server looked up, kept in the URL's hash so a link to the page can carry it (`/status#<server id>`). A search
 * param would not do: the router reads a number that long as a float, and loses its last digits. The server never
 * sees a hash, so it is read once hydrated.
 */
export function useServerLookup() {
	const navigate = useNavigate();
	const router = useRouter();
	const hydrated = useHydrated();
	const hash = useLocation({ select: (location) => location.hash });
	const [source, setSource] = useState(initialLookupSource);

	// A link opened while the page is up changes the hash without loading the page again. What was picked is then dropped
	// for good, not only hidden: going back must not bring it up again.
	const settled = settleLookupSource(source, hash);
	if (settled !== source) {
		setSource(settled);
	}

	function selectGuild(guildId: Snowflake | null) {
		// Read here instead of taken from the render, so that the function, which every server's button gets, stays the same
		const { hash: currentHash } = router.state.location;

		// Kept when it already names that server, or none as each key of an unfinished ID does: nothing renders then
		setSource((current) =>
			lookedUpGuildId(current, currentHash) === guildId ? current : { guildId, hash: currentHash, status: "picked" },
		);

		const nextHash = guildId ?? "";
		if (nextHash !== currentHash) {
			void navigate({ hash: nextHash, hashScrollIntoView: false, replace: true, resetScroll: false, to: "." });
		}
	}

	return { guildId: lookedUpGuildId(settled, hydrated ? hash : ""), selectGuild };
}

export function ServerLookup({ guildId, onSelect, shards }: ServerLookupProps) {
	// The user the root route loads. The API would only refuse to list the servers of a signed-out visitor
	const { data: user } = useQuery({ ...currentUserQueryOptions(), enabled: false });
	// Only the browser asks, once the page is up: the status never waits for Discord's answer
	const { data: guilds } = useQuery({ ...userGuildsQueryOptions(), enabled: !!user });
	const lurkrGuilds = guilds?.filter((guild) => guild.botIn);

	const shard = guildId ? shardOfGuild(shards, guildId) : undefined;
	const guildName = guildId ? lurkrGuilds?.find((guild) => guild.id === guildId)?.name : undefined;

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
						const guildShard = shardOfGuild(shards, guild.id);

						return (
							<ServerButton
								guild={guild}
								health={guildShard ? shardHealth(guildShard) : undefined}
								key={guild.id}
								onSelect={onSelect}
								selected={guild.id === guildId}
							/>
						);
					})}
				</ul>
			) : null}

			<ServerIdField guildId={guildId} onSelect={onSelect} />

			{shard ? <LookupResult guildName={guildName} shard={shard} /> : null}
		</Card>
	);
}

/** One of the user's servers. It takes the shard's health, not the shard, whose other numbers change at each refresh. */
function ServerButton({ guild, health, onSelect, selected }: ServerButtonProps) {
	return (
		<li className="max-w-full">
			<Button
				aria-pressed={selected}
				className="max-w-full"
				onPress={() => onSelect(selected ? null : guild.id)}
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
				{health ? <HealthDot health={health} /> : null}
			</Button>
		</li>
	);
}

function ServerIdField({ guildId, onSelect }: ServerIdFieldProps) {
	// What is typed while it names no server. It stays in here, so that a key renders the field and not the page
	const [draft, setDraft] = useState("");

	// Dropped for good once a server is looked up: it must not come back when that one is cleared
	if (guildId && draft) {
		setDraft("");
	}

	const term = guildId ?? draft;
	const isInvalid = term !== "" && !guildId;

	function changeTerm(value: string) {
		const next = value.trim();
		const nextGuildId = lookupGuildId(next);
		setDraft(nextGuildId ? "" : next);
		onSelect(nextGuildId);
	}

	return (
		<div className="flex flex-col gap-1.5">
			<SearchField
				aria-label="Server ID"
				className="w-full sm:max-w-sm"
				isInvalid={isInvalid}
				onChange={changeTerm}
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
			<span aria-hidden className={clsx("size-2 shrink-0 rounded-full ring-2 ring-background", dot)} />
			<span className="sr-only">{label}</span>
		</>
	);
}

interface ServerLookupProps {
	readonly guildId: Snowflake | null;
	/** Looks a server up, or none. */
	readonly onSelect: (guildId: Snowflake | null) => void;
	readonly shards: readonly Shard[];
}

interface ServerButtonProps extends Pick<ServerLookupProps, "onSelect"> {
	readonly guild: UserGuild;
	readonly health: ShardHealth | undefined;
	readonly selected: boolean;
}

type ServerIdFieldProps = Pick<ServerLookupProps, "guildId" | "onSelect">;
