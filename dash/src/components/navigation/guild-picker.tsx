import { Dropdown, Label, RouterProvider } from "@heroui/react";
import { selectVariants } from "@heroui/styles";
import { useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import type { GuildMetadata, UserGuildInfo } from "@/lib/guild.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";

// The server picker opens a menu of links, so it is a dropdown, but it has to read like the other pickers: its
// trigger takes the styles of a select's.
const picker = selectVariants();

export function GuildPicker({ className, guild, guilds }: GuildPickerProps) {
	const router = useRouter();

	return (
		// Menu items with an `href` are links, which this makes navigate through the router instead of reloading.
		<RouterProvider navigate={(href) => void router.navigate({ href })}>
			<Dropdown>
				<Dropdown.Trigger
					aria-label={`Server: ${guild.name}`}
					className={picker.trigger({ className: clsx("w-full items-center gap-3", className) })}
				>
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

interface GuildPickerProps {
	readonly className?: string;
	readonly guild: GuildMetadata;
	readonly guilds: UserGuildInfo[];
}
