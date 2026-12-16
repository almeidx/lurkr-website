import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import Patreon from "~icons/fa-brands/patreon";
import type { GuildMetadata } from "@/modules/dashboard/api-types.ts";
import { MenuFrame, PICKER_CLASS_NAME } from "@/modules/dashboard/dashboard-menu-skeleton.tsx";
import { GuildPicker } from "@/modules/dashboard/guild-picker.tsx";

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
