import { Focusable, Skeleton, Tooltip } from "@heroui/react";
import { buttonVariants, inputVariants } from "@heroui/styles";
import { Link, type LinkProps } from "@tanstack/react-router";
import { matchSorter } from "match-sorter";
import { type ChangeEvent, type ComponentProps, type SubmitEvent, useRef, useState } from "react";
import Send from "~icons/material-symbols/send";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { guildIcon, type Snowflake } from "@/utils/discord-cdn.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";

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
			<form className="mt-12 flex max-w-full items-center gap-4 px-4" onSubmit={handleSubmit}>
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

const SKELETON_GUILDS = 10;

/** The list while its servers load: the search box and two rows of icons. */
export function GuildSearchListSkeleton() {
	return (
		<>
			<div className="mt-12 flex items-center gap-4">
				<Skeleton className="h-10.5 w-72 rounded-field sm:h-9.5 md:w-96" />
				<Skeleton className="size-10 rounded-3xl md:size-9" />
			</div>

			<div className="my-7 flex max-w-2xl flex-wrap justify-center gap-12">
				{Array.from({ length: SKELETON_GUILDS }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="size-20 rounded-2xl" key={index} />
				))}
			</div>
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
