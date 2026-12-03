import { buttonVariants, inputVariants } from "@heroui/styles";
import { Link, type LinkProps } from "@tanstack/react-router";
import { matchSorter } from "match-sorter";
import { type ChangeEvent, type PropsWithChildren, useState } from "react";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { Send } from "@/components/icons/mdi/send.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { guildIcon, type Snowflake } from "@/utils/discord-cdn.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";

const CURRENT_PAGE = { invite: false, to: { to: "." } } as const satisfies GuildLink;

export function GuildSearchList<Guild extends SearchableGuild>({
	guilds,
	link,
	linkById,
}: GuildSearchListProps<Guild>) {
	const [term, setTerm] = useState("");

	const filteredGuilds = matchSorter(guilds, term, { keys: ["name", "id"] });
	const targetGuild =
		filteredGuilds.length === 1
			? filteredGuilds[0]
			: isSnowflake(term)
				? filteredGuilds.find((guild) => guild.id === term)
				: undefined;
	const target = targetGuild ? link(targetGuild) : isSnowflake(term) ? linkById?.(term) : undefined;

	function handleTermChange(event: ChangeEvent<HTMLInputElement>) {
		setTerm(event.target.value);
	}

	return (
		<>
			<div className="mt-12 flex items-center gap-4">
				<input
					aria-label="Search servers"
					className={inputVariants({ className: "w-72 md:w-96" })}
					onChange={handleTermChange}
					placeholder={guilds.length || !linkById ? "Enter a server name or id…" : "Enter a server id…"}
					type="text"
					value={term}
				/>

				<GuildAnchor
					className={buttonVariants({ isIconOnly: true, variant: "primary" })}
					disabled={!target}
					link={target ?? CURRENT_PAGE}
				>
					<span className="sr-only">
						{target?.invite ? "Add Lurkr to the searched server" : "Go to the searched server"}
					</span>
					<Send />
				</GuildAnchor>
			</div>

			{guilds.length ? (
				<div className="my-7 flex max-w-2xl flex-wrap justify-center gap-12 px-10">
					{filteredGuilds.map((guild, idx) => (
						<GuildAnchor
							className="group relative flex size-20 items-center justify-center rounded-2xl border border-border bg-surface"
							key={guild.id}
							link={link(guild)}
						>
							<div
								className="invisible absolute -top-14 -left-11 z-50 w-40 rounded-xl bg-overlay px-3 py-2 text-sm text-overlay-foreground shadow-overlay group-focus-within:visible group-hover:visible"
								role="tooltip"
							>
								<p className="truncate text-center">{guild.name}</p>

								<div className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-overlay" />
							</div>

							<ImageWithFallback
								alt={`${guild.name} server icon`}
								className="size-19 rounded-full"
								fallback={fallbackAvatarImg}
								height={76}
								loading={idx < 25 ? "eager" : "lazy"}
								src={guildIcon(guild.id, guild.icon)}
								width={76}
							/>
						</GuildAnchor>
					))}
				</div>
			) : null}
		</>
	);
}

function GuildAnchor({
	children,
	className,
	disabled,
	link,
}: PropsWithChildren<{ className: string; disabled?: boolean; link: GuildLink }>) {
	return link.invite ? (
		<a aria-disabled={disabled} className={className} href={link.href}>
			{children}
		</a>
	) : (
		<Link aria-disabled={disabled} className={className} {...link.to}>
			{children}
		</Link>
	);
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
	/** Where a server id that matches none of `guilds` leads. Without it, such ids lead nowhere. */
	readonly linkById?: (id: Snowflake) => GuildLink;
}
