import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";
import FormatListBulleted from "~icons/material-symbols/format-list-bulleted";
import MiscellaneousServices from "~icons/material-symbols/manufacturing";
import EmojiEmotions from "~icons/material-symbols/mood";
import RocketLaunch from "~icons/material-symbols/rocket-launch";
import Settings from "~icons/material-symbols/settings";
import Signpost from "~icons/material-symbols/signpost";
import SmartToy from "~icons/material-symbols/smart-toy";
import TrendingUp from "~icons/material-symbols/trending-up";
import Warning from "~icons/material-symbols/warning";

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
