import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";
import Campaign from "~icons/material-symbols/campaign";
import FormatListBulleted from "~icons/material-symbols/format-list-bulleted";
import GroupAdd from "~icons/material-symbols/group-add";
import Key from "~icons/material-symbols/key";
import EmojiEmotions from "~icons/material-symbols/mood";
import RocketLaunch from "~icons/material-symbols/rocket-launch";
import Settings from "~icons/material-symbols/settings";
import Signpost from "~icons/material-symbols/signpost";
import SmartToy from "~icons/material-symbols/smart-toy";
import TrendingUp from "~icons/material-symbols/trending-up";
import Warning from "~icons/material-symbols/warning";

interface DashboardSection {
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly id: string;
	/** The section's name, in the menus and as its page's title. */
	readonly label: string;
	/** The section's route, to link to with a `guildId` param. */
	readonly to: Extract<LinkProps["to"], `/guilds/$guildId${string}`>;
}

/** The pages of a guild's dashboard, in the order of its menus. */
export const DASHBOARD_SECTIONS = [
	{ icon: Settings, id: "overview", label: "Overview", to: "/guilds/$guildId" },
	{ icon: TrendingUp, id: "leveling", label: "Leveling", to: "/guilds/$guildId/leveling" },
	{ icon: SmartToy, id: "import", label: "Import Bots", to: "/guilds/$guildId/import" },
	{ icon: RocketLaunch, id: "multipliers", label: "Multipliers", to: "/guilds/$guildId/multipliers" },
	{ icon: FormatListBulleted, id: "roles", label: "Role Management", to: "/guilds/$guildId/roles" },
	{ icon: Signpost, id: "milestones", label: "Milestones", to: "/guilds/$guildId/milestones" },
	{ icon: GroupAdd, id: "growth", label: "Member Growth", to: "/guilds/$guildId/growth" },
	{ icon: EmojiEmotions, id: "emojis", label: "Emoji List", to: "/guilds/$guildId/emojis" },
	{ icon: Campaign, id: "auto-publishing", label: "Auto-Publishing", to: "/guilds/$guildId/auto-publishing" },
	{ icon: Key, id: "api-keys", label: "API Keys", to: "/guilds/$guildId/api-keys" },
	{ icon: Warning, id: "danger", label: "Danger Zone", to: "/guilds/$guildId/danger" },
] as const satisfies readonly DashboardSection[];

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]["id"];

export function dashboardSectionLabel(id: DashboardSectionId) {
	return DASHBOARD_SECTIONS.find((section) => section.id === id)!.label;
}
