import { Skeleton } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import Patreon from "~icons/fa-brands/patreon";
import { DASHBOARD_SECTIONS } from "@/components/navigation/dashboard-sections.ts";
import { GuildPicker, GuildPickerSkeleton } from "@/components/navigation/guild-picker.tsx";
import type { GuildMetadata } from "@/lib/guild.ts";

const PICKER_CLASS_NAME = "max-w-66";

export function DashboardMenu({ guild }: { readonly guild: GuildMetadata }) {
	return (
		<MenuFrame
			guildId={guild.id}
			picker={<GuildPicker className={PICKER_CLASS_NAME} guild={guild} />}
			premium={
				<Link
					className={buttonVariants({
						className: guild.premium
							? undefined
							: "bg-linear-(--patreon-gradient) font-bold text-black before:absolute before:inset-1 before:-z-10 before:rounded-3xl before:bg-linear-(--patreon-gradient) before:blur-lg",
						fullWidth: true,
						size: "lg",
						variant: guild.premium ? "outline" : "primary",
					})}
					to="/premium"
				>
					<Patreon />
					{guild.premium ? "Perks Active" : "Get increased limits"}
				</Link>
			}
		/>
	);
}

/** The menu while its guild loads. The sections are links already: they only need the guild's id. */
export function DashboardMenuSkeleton({ guildId }: { readonly guildId: string }) {
	return (
		<MenuFrame
			guildId={guildId}
			picker={<GuildPickerSkeleton className={PICKER_CLASS_NAME} />}
			premium={<Skeleton className="h-11 w-full rounded-3xl md:h-10" />}
		/>
	);
}

function MenuFrame({ guildId, picker, premium }: MenuFrameProps) {
	return (
		// The picker and the links stretch to one width: centred on their own, a long server name made the picker wider
		<div className="flex flex-col gap-6 bg-transparent py-0 pr-8 pl-4 md:sticky md:top-12">
			{picker}

			<div>
				{premium}

				<aside className="mt-6 mb-2">
					<ul className="flex flex-col gap-1 whitespace-nowrap">
						{DASHBOARD_SECTIONS.map(({ icon: Icon, label, to }) => (
							<li key={to}>
								<Link
									activeOptions={{ exact: true }}
									activeProps={{ className: "bg-default" }}
									className="flex items-center gap-5 rounded-2xl px-5 py-3 transition-colors hover:bg-default"
									params={{ guildId }}
									to={to}
								>
									<Icon className="size-5 shrink-0" />

									<span className="font-semibold">{label}</span>
								</Link>
							</li>
						))}
					</ul>
				</aside>
			</div>
		</div>
	);
}

interface MenuFrameProps {
	readonly guildId: string;
	readonly picker: ReactNode;
	readonly premium: ReactNode;
}
