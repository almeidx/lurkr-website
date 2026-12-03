import { ChevronDown } from "@gravity-ui/icons";
import { Dropdown, Label, RouterProvider } from "@heroui/react";
import { Link, useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { Patreon } from "@/components/icons/Patreon.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { DASHBOARD_SECTIONS } from "@/components/navigation/dashboard-sections.ts";
import type { GuildMetadata, UserGuildInfo } from "@/lib/guild.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";

export function DashboardMenu({ guild, guilds }: DashboardMenuProps) {
	const router = useRouter();

	return (
		<div className="flex flex-col items-center gap-6 bg-transparent py-0 pr-8 pl-12 md:sticky md:top-12">
			{/* Menu items with an `href` are links, which this makes navigate through the router instead of reloading. */}
			<RouterProvider navigate={(href) => void router.navigate({ href })}>
				<Dropdown>
					<Dropdown.Trigger className="flex w-full max-w-66 items-center justify-between rounded-lg bg-dark-gray px-3 py-2 shadow-inner">
						<div className="flex items-center gap-2 rounded-lg">
							<ImageWithFallback
								alt={`${guild.name}'s icon`}
								className="size-7 rounded-lg"
								fallback={fallbackAvatarImg}
								height={28}
								src={guildIcon(guild.id, guild.icon)}
								width={28}
							/>

							<p className="line-clamp-1">{guild.name}</p>
						</div>

						<ChevronDown aria-hidden className="size-4 shrink-0" />
					</Dropdown.Trigger>

					<Dropdown.Popover className="w-(--trigger-width) rounded-lg bg-dark-gray" maxHeight={384}>
						<Dropdown.Menu aria-label="Servers">
							{guilds.map((guild) => (
								<Dropdown.Item
									className="gap-2 rounded-lg px-1.5 py-2 data-focus-visible:bg-white/10 data-hovered:bg-white/10"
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

									<Label className="line-clamp-1 text-base font-normal">{guild.name}</Label>
								</Dropdown.Item>
							))}
						</Dropdown.Menu>
					</Dropdown.Popover>
				</Dropdown>
			</RouterProvider>

			<div>
				<Link
					className={clsx(
						"relative flex w-full rounded-lg px-3 py-2 font-bold",
						guild.premium
							? "border border-white text-white"
							: "text-black before:absolute before:inset-1 before:rounded-lg before:bg-linear-(--patreon-gradient) before:blur-lg after:absolute after:inset-0 after:z-10 after:rounded-lg after:bg-linear-(--patreon-gradient)",
					)}
					to="/premium"
				>
					<span className="z-20 flex items-center justify-center gap-3 text-xl">
						<Patreon className="size-6" />
						{guild.premium ? "Perks Active" : "Get Premium"}
					</span>
				</Link>

				<aside className="mt-6 mb-2">
					<ul className="flex flex-col gap-1 whitespace-nowrap">
						{DASHBOARD_SECTIONS.map(({ danger, icon: Icon, iconClassName, label, to }) => (
							<li key={to}>
								<Link
									activeOptions={{ exact: true }}
									activeProps={{ className: "bg-white/10" }}
									className="flex items-center gap-7 rounded-xl py-2 pr-5 pl-3 transition-colors hover:bg-white/10"
									params={{ guildId: guild.id }}
									to={to}
								>
									<div className="flex size-9 items-center justify-center rounded-xl bg-darker">
										<Icon className={clsx("size-5", iconClassName)} />
									</div>

									<span className={clsx("font-semibold", danger && "text-red")}>{label}</span>
								</Link>
							</li>
						))}
					</ul>
				</aside>
			</div>
		</div>
	);
}

interface DashboardMenuProps {
	readonly guild: GuildMetadata;
	readonly guilds: UserGuildInfo[];
}
