import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import Patreon from "~icons/fa-brands/patreon";
import type { GuildMetadata } from "@/modules/dashboard/api-types.ts";
import { MenuFrame } from "@/modules/dashboard/dashboard-menu-skeleton.tsx";
import { GuildPicker } from "@/modules/dashboard/guild-picker.tsx";

export function DashboardMenu({ guild }: { readonly guild: GuildMetadata }) {
	return (
		<MenuFrame
			guildId={guild.id}
			picker={<GuildPicker guild={guild} />}
			premium={
				<Link
					className={buttonVariants({
						className: guild.premium ? undefined : "bg-linear-100 from-[#a2fbec] to-[#f7b6fb] font-bold text-navy",
						fullWidth: true,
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
