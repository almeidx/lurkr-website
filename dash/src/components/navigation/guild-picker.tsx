import { Dropdown, Label, RouterProvider, Skeleton } from "@heroui/react";
import { selectVariants } from "@heroui/styles";
import { useQuery } from "@tanstack/react-query";
import { useHydrated, useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import type { GuildMetadata, UserGuildInfo } from "@/lib/guild.ts";
import { userGuildsQueryOptions } from "@/routes/guilds/-queries.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";

// The server picker opens a menu of links, so it is a dropdown, but it has to read like the other pickers: its
// trigger takes the styles of a select's.
const picker = selectVariants();

function triggerClassName(className: string | undefined) {
	return picker.trigger({ className: clsx("w-full items-center gap-3", className) });
}

/**
 * The current server, opening a menu of the user's other servers with Lurkr in them. Discord is slow to list those: until
 * they load, and if they fail to, the picker shows the current server without opening.
 */
export function GuildPicker({ className, guild }: GuildPickerProps) {
	// Not suspended: a list that failed to load is picked up again by the next fetch of it. It is `null` for an
	// expired session, which is no list either.
	const { data: guilds } = useQuery({
		...userGuildsQueryOptions(),
		select: (userGuilds) => userGuilds?.filter((userGuild) => userGuild.botIn),
	});
	// The list is streamed: it can reach the browser before the page hydrates, after the server rendered without it. The
	// menu waits for hydration, so the first render is the server's whichever came first.
	const hydrated = useHydrated();

	return guilds && hydrated ? (
		<GuildMenu className={className} guild={guild} guilds={guilds} />
	) : (
		<CurrentGuild className={className} guild={guild} />
	);
}

/** The picker while the current server loads. */
export function GuildPickerSkeleton({ className }: { readonly className?: string }) {
	return (
		<div className={triggerClassName(className)}>
			<Skeleton className="size-9 shrink-0 rounded-xl" />
			<Skeleton className="h-4 flex-1 rounded-lg" />
			<ChevronDown aria-hidden className={picker.indicator({ className: "size-4" })} />
		</div>
	);
}

function GuildMenu({ className, guild, guilds }: GuildPickerProps & { readonly guilds: readonly UserGuildInfo[] }) {
	const router = useRouter();

	return (
		// Menu items with an `href` are links, which this makes navigate through the router instead of reloading.
		<RouterProvider navigate={(href) => void router.navigate({ href })}>
			<Dropdown>
				<Dropdown.Trigger aria-label={`Server: ${guild.name}`} className={triggerClassName(className)}>
					<TriggerContent guild={guild} />
				</Dropdown.Trigger>

				<Dropdown.Popover className="w-(--trigger-width) min-w-0" maxHeight={384}>
					<Dropdown.Menu aria-label="Servers">
						{guilds.map((guild) => (
							<Dropdown.Item
								href={router.buildLocation({ params: { guildId: guild.id }, to: "/guilds/$guildId" }).href}
								id={guild.id}
								key={guild.id}
								textValue={guild.name}
							>
								<ImageWithFallback
									alt={`${guild.name}'s icon`}
									className="rounded-lg"
									fallback={fallbackAvatarImg}
									height={32}
									src={guildIcon(guild.id, guild.icon)}
									width={32}
								/>

								<Label className="line-clamp-1">{guild.name}</Label>
							</Dropdown.Item>
						))}
					</Dropdown.Menu>
				</Dropdown.Popover>
			</Dropdown>
		</RouterProvider>
	);
}

function CurrentGuild({ className, guild }: GuildPickerProps) {
	return (
		<div className={triggerClassName(className)}>
			<TriggerContent guild={guild} />
		</div>
	);
}

function TriggerContent({ guild }: { readonly guild: GuildMetadata }) {
	return (
		<>
			<ImageWithFallback
				alt=""
				className="size-9 shrink-0 rounded-xl"
				fallback={fallbackAvatarImg}
				height={36}
				src={guildIcon(guild.id, guild.icon)}
				width={36}
			/>

			<span className={picker.value({ className: "truncate font-semibold" })}>{guild.name}</span>

			<ChevronDown aria-hidden className={picker.indicator({ className: "size-4" })} />
		</>
	);
}

interface GuildPickerProps {
	readonly className?: string;
	readonly guild: GuildMetadata;
}
