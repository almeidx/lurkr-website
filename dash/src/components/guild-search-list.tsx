import { Focusable, Tooltip } from "@heroui/react";
import { buttonVariants, inputVariants } from "@heroui/styles";
import { Link, type LinkProps } from "@tanstack/react-router";
import { matchSorter } from "match-sorter";
import { type ChangeEvent, type ComponentProps, memo, type SubmitEvent, useRef, useState } from "react";
import Send from "~icons/material-symbols/send";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { isSnowflake, type Snowflake } from "@/utils/snowflake.ts";

const CURRENT_PAGE = { invite: false, to: { to: "." } } as const satisfies GuildLink;

function GuildTile<Guild extends SearchableGuild>({ guild, link, loading }: GuildTileProps<Guild>) {
	return (
		<Tooltip closeDelay={0} delay={0}>
			<Focusable>
				<GuildAnchor className="flex w-20 flex-col items-center gap-2 rounded-2xl" link={link(guild)}>
					<span className="flex size-20 items-center justify-center rounded-2xl border border-border bg-surface">
						<ImageWithFallback
							alt={`${guild.name} server icon`}
							className="size-19 rounded-full"
							height={76}
							loading={loading}
							src={guildIcon(guild.id, guild.icon)}
							width={76}
						/>
					</span>

					{/* Nothing hovers on a touch screen to show the tooltip: the full name is under the icon there instead */}
					<span aria-hidden className="hidden text-center text-xs break-words any-pointer-coarse:block">
						{guild.name}
					</span>
				</GuildAnchor>
			</Focusable>

			<Tooltip.Content className="max-w-40" placement="top" showArrow>
				<Tooltip.Arrow />
				<p className="truncate">{guild.name}</p>
			</Tooltip.Content>
		</Tooltip>
	);
}

// Every key in the search makes the whole list again, though most tiles stay as they are.
// The assertion keeps the type parameter, which `memo` drops.
const MemoizedGuildTile = memo(GuildTile) as typeof GuildTile;

export function GuildSearchList<Guild extends SearchableGuild>({ direct, guilds, link }: GuildSearchListProps<Guild>) {
	const [term, setTerm] = useState("");
	const targetRef = useRef<HTMLAnchorElement>(null);

	const filteredGuilds = matchSorter(guilds, term, { keys: ["name", "id"] });
	const targetGuild =
		filteredGuilds.length === 1
			? filteredGuilds[0]
			: isSnowflake(term)
				? filteredGuilds.find((guild) => guild.id === term)
				: undefined;
	const target = targetGuild ? link(targetGuild) : direct?.link(term);

	function handleTermChange(event: ChangeEvent<HTMLInputElement>) {
		setTerm(event.target.value);
	}

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();

		if (target) {
			targetRef.current?.click();
		}
	}

	return (
		<>
			<form className="flex max-w-full items-center gap-4" onSubmit={handleSubmit}>
				<input
					aria-label="Search servers"
					className={inputVariants({ className: "w-72 min-w-0 md:w-96" })}
					onChange={handleTermChange}
					placeholder={
						direct
							? guilds.length
								? `Enter a server name, ${direct.label}…`
								: `Enter a server ${direct.label}…`
							: "Enter a server name or id…"
					}
					type="text"
					value={term}
				/>

				<GuildAnchor
					className={buttonVariants({ isIconOnly: true, variant: "primary" })}
					disabled={!target}
					link={target ?? CURRENT_PAGE}
					ref={targetRef}
				>
					<span className="sr-only">
						{target?.invite ? "Add Lurkr to the searched server" : "Go to the searched server"}
					</span>
					<Send />
				</GuildAnchor>
			</form>

			{guilds.length ? (
				<div className="mt-7 flex max-w-2xl flex-wrap justify-center gap-12">
					{filteredGuilds.map((guild, idx) => (
						<MemoizedGuildTile guild={guild} key={guild.id} link={link} loading={idx < 25 ? "eager" : "lazy"} />
					))}
				</div>
			) : null}
		</>
	);
}

function GuildAnchor({ children, disabled, link, ...props }: GuildAnchorProps) {
	return link.invite ? (
		<a {...props} aria-disabled={disabled} href={link.href}>
			{children}
		</a>
	) : (
		<Link {...props} aria-disabled={disabled} {...link.to}>
			{children}
		</Link>
	);
}

interface GuildTileProps<Guild extends SearchableGuild> {
	readonly guild: Guild;
	readonly link: (guild: Guild) => GuildLink;
	readonly loading: "eager" | "lazy";
}

interface GuildAnchorProps extends Omit<ComponentProps<"a">, "href"> {
	readonly className: string;
	readonly disabled?: boolean;
	readonly link: GuildLink;
}

export type GuildLink =
	| { readonly invite: false; readonly to: Pick<LinkProps, "params" | "to"> }
	| { readonly href: string; readonly invite: true };

interface SearchableGuild {
	readonly icon: string | null;
	readonly id: Snowflake;
	readonly name: string;
}

interface GuildSearchListProps<Guild extends SearchableGuild> {
	readonly guilds: Guild[];
	readonly link: (guild: Guild) => GuildLink;
	/** Lets a typed term that matches none of `guilds` lead somewhere. Without it, such terms lead nowhere. */
	readonly direct?: {
		/** What can be typed, completing "Enter a server …". */
		readonly label: string;
		/** Where the term leads, if it is valid. */
		readonly link: (term: string) => GuildLink | undefined;
	};
}
