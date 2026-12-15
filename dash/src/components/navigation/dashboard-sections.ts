import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";
import FormatListBulleted from "~icons/material-symbols/format-list-bulleted";
import GroupAdd from "~icons/material-symbols/group-add";
import Key from "~icons/material-symbols/key";
import MiscellaneousServices from "~icons/material-symbols/manufacturing";
import EmojiEmotions from "~icons/material-symbols/mood";
import RocketLaunch from "~icons/material-symbols/rocket-launch";
import Settings from "~icons/material-symbols/settings";
import Signpost from "~icons/material-symbols/signpost";
import SmartToy from "~icons/material-symbols/smart-toy";
import TrendingUp from "~icons/material-symbols/trending-up";
import Warning from "~icons/material-symbols/warning";

interface DashboardSection {
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly label: string;
	/** The section's route, to link to with a `guildId` param. */
	readonly to: Extract<LinkProps["to"], `/guilds/$guildId${string}`>;
}

export const DASHBOARD_SECTIONS: readonly DashboardSection[] = [
	{ icon: Settings, label: "Overview", to: "/guilds/$guildId" },
	{ icon: TrendingUp, label: "Leveling", to: "/guilds/$guildId/leveling" },
	{ icon: SmartToy, label: "Import Bots", to: "/guilds/$guildId/import" },
	{ icon: RocketLaunch, label: "Multipliers", to: "/guilds/$guildId/multipliers" },
	{ icon: FormatListBulleted, label: "Role Management", to: "/guilds/$guildId/roles" },
	{ icon: Signpost, label: "Milestones", to: "/guilds/$guildId/milestones" },
	{ icon: GroupAdd, label: "Member Growth", to: "/guilds/$guildId/growth" },
	{ icon: EmojiEmotions, label: "Emoji List", to: "/guilds/$guildId/emojis" },
	{ icon: MiscellaneousServices, label: "Miscellaneous", to: "/guilds/$guildId/miscellaneous" },
	{ icon: Key, label: "API Keys", to: "/guilds/$guildId/api-keys" },
	{ icon: Warning, label: "Danger Zone", to: "/guilds/$guildId/danger" },
];
