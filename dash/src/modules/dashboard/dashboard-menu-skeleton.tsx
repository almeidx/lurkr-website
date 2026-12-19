import { Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { GuildPickerSkeleton } from "@/modules/dashboard/guild-picker-skeleton.tsx";
import { DASHBOARD_MENU } from "@/modules/dashboard/sections.ts";

/** The menu while its guild loads. The sections are links already: they only need the guild's id. */
export function DashboardMenuSkeleton({ guildId }: { readonly guildId: string }) {
	return (
		<MenuFrame
			guildId={guildId}
			picker={<GuildPickerSkeleton />}
			premium={<Skeleton className="h-11 w-full rounded-3xl md:h-10" />}
		/>
	);
}

/** The picker, the sections' links and the premium button: the menu and its skeleton. */
export function MenuFrame({ guildId, picker, premium }: MenuFrameProps) {
	return (
		<div className="flex flex-col gap-4 rounded-3xl bg-surface p-3 shadow-surface">
			{picker}

			<nav aria-label="Dashboard" className="flex flex-col gap-4">
				{DASHBOARD_MENU.map(({ name, sections }) => (
					<div key={name ?? "overview"}>
						{name ? <p className="px-4 pb-1 text-sm font-bold text-muted">{name}</p> : null}

						<ul className="flex flex-col gap-0.5">
							{sections.map(({ icon: Icon, label, to }) => (
								<li key={to}>
									<Link
										activeOptions={{ exact: true }}
										activeProps={{ className: "bg-accent text-accent-foreground" }}
										className="flex min-h-10 items-center gap-4 rounded-2xl px-4 font-semibold transition-colors"
										inactiveProps={{ className: "hover:bg-default" }}
										params={{ guildId }}
										to={to}
									>
										<Icon aria-hidden className="size-5 shrink-0" />
										{label}
									</Link>
								</li>
							))}
						</ul>
					</div>
				))}

				{premium}
			</nav>
		</div>
	);
}

interface MenuFrameProps {
	readonly guildId: string;
	readonly picker: ReactNode;
	readonly premium: ReactNode;
}
