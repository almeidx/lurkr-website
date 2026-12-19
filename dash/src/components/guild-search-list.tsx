import { buttonVariants, inputVariants } from "@heroui/styles";
import { Link, type LinkProps } from "@tanstack/react-router";
import { matchSorter } from "match-sorter";
import { type ChangeEvent, type ComponentProps, type SubmitEvent, useRef, useState } from "react";
import ArrowRight from "~icons/gravity-ui/arrow-right";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { isSnowflake, type Snowflake } from "@/utils/snowflake.ts";

const CURRENT_PAGE = { invite: false, to: { to: "." } } as const satisfies GuildLink;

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
			<form className="flex w-full max-w-xl items-center gap-3" onSubmit={handleSubmit}>
				<input
					aria-label="Search servers"
					className={inputVariants({ className: "h-12 min-w-0 flex-1 text-base" })}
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
					className={buttonVariants({ className: "size-12 shrink-0 md:size-12", isIconOnly: true, variant: "primary" })}
					disabled={!target}
					link={target ?? CURRENT_PAGE}
					ref={targetRef}
				>
					<span className="sr-only">
						{target?.invite ? "Add Lurkr to the searched server" : "Go to the searched server"}
					</span>
					<ArrowRight aria-hidden />
				</GuildAnchor>
			</form>

			{guilds.length ? (
				<ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
					{filteredGuilds.map((guild, idx) => {
						const guildLink = link(guild);

						return (
							<li key={guild.id}>
								<GuildAnchor
									className="lift flex h-full min-h-20 items-center gap-4 rounded-3xl bg-surface p-3 pr-5 hover:bg-overlay"
									link={guildLink}
								>
									<ImageWithFallback
										alt=""
										className="size-14 shrink-0 rounded-2xl"
										height={56}
										loading={idx < 25 ? "eager" : "lazy"}
										src={guildIcon(guild.id, guild.icon)}
										width={56}
									/>

									<span className="min-w-0">
										<span className="line-clamp-2 font-bold wrap-anywhere">{guild.name}</span>
										{guildLink.invite ? <span className="text-sm text-muted">Add Lurkr</span> : null}
									</span>
								</GuildAnchor>
							</li>
						);
					})}
				</ul>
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
	/** Lets a typed term that matches none of `guilds` lead somewhere. Without it, such terms lead nowhere. */
	readonly direct?: {
		/** What can be typed, completing "Enter a server …". */
		readonly label: string;
		/** Where the term leads, if it is valid. */
		readonly link: (term: string) => GuildLink | undefined;
	};
}
