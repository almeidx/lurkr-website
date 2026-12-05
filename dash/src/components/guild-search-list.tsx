import { Focusable, Tooltip } from "@heroui/react";
import { buttonVariants, inputVariants } from "@heroui/styles";
import { Link, type LinkProps } from "@tanstack/react-router";
import { matchSorter } from "match-sorter";
import { type ChangeEvent, type ComponentProps, useState } from "react";
import Send from "~icons/material-symbols/send";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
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
				<div className="my-7 flex max-w-2xl flex-wrap justify-center gap-12">
					{filteredGuilds.map((guild, idx) => (
						<Tooltip closeDelay={0} delay={0} key={guild.id}>
							<Focusable>
								<GuildAnchor className="flex w-20 flex-col items-center gap-2 rounded-2xl" link={link(guild)}>
									<span className="flex size-20 items-center justify-center rounded-2xl border border-border bg-surface">
										<ImageWithFallback
											alt={`${guild.name} server icon`}
											className="size-19 rounded-full"
											fallback={fallbackAvatarImg}
											height={76}
											loading={idx < 25 ? "eager" : "lazy"}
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
	/** Where a server id that matches none of `guilds` leads. Without it, such ids lead nowhere. */
	readonly linkById?: (id: Snowflake) => GuildLink;
}
