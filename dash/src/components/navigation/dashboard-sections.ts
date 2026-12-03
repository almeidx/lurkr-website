import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";
import { EmojiEmotions } from "@/components/icons/mdi/emoji-emotions.tsx";
import { FormatListBulleted } from "@/components/icons/mdi/format-list-bulleted.tsx";
import { MiscellaneousServices } from "@/components/icons/mdi/miscellaneous-services.tsx";
import { RocketLaunch } from "@/components/icons/mdi/rocket-launch.tsx";
import { Settings } from "@/components/icons/mdi/settings.tsx";
import { Signpost } from "@/components/icons/mdi/signpost.tsx";
import { SmartToy } from "@/components/icons/mdi/smart-toy.tsx";
import { TrendingUp } from "@/components/icons/mdi/trending-up.tsx";
import { Warning } from "@/components/icons/mdi/warning.tsx";

interface DashboardSection {
	readonly danger?: boolean;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly iconClassName?: string;
	readonly label: string;
	/** The section's route, to link to with a `guildId` param. */
	readonly to: Extract<LinkProps["to"], `/guilds/$guildId${string}`>;
}

export const DASHBOARD_SECTIONS: readonly DashboardSection[] = [
	{ icon: Settings, label: "Overview", to: "/guilds/$guildId" },
	{ icon: TrendingUp, iconClassName: "text-accent", label: "Leveling", to: "/guilds/$guildId/leveling" },
	{ icon: SmartToy, label: "Import Bots", to: "/guilds/$guildId/import" },
	{ icon: RocketLaunch, iconClassName: "text-[#82cbff]", label: "Multipliers", to: "/guilds/$guildId/multipliers" },
	{ icon: FormatListBulleted, iconClassName: "text-[#d2ffae]", label: "Role Management", to: "/guilds/$guildId/roles" },
	{ icon: Signpost, iconClassName: "text-[#804994]", label: "Milestones", to: "/guilds/$guildId/milestones" },
	{ icon: EmojiEmotions, iconClassName: "text-[#ffe87c]", label: "Emoji List", to: "/guilds/$guildId/emojis" },
	{
		icon: MiscellaneousServices,
		iconClassName: "text-[#73ffc4]",
		label: "Miscellaneous",
		to: "/guilds/$guildId/miscellaneous",
	},
	{ danger: true, icon: Warning, iconClassName: "text-[#ff9254]", label: "Danger Zone", to: "/guilds/$guildId/danger" },
];
