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
	/** Under the title of the section's page. */
	readonly description?: string;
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
	{
		description: "Reward your member's activity with levels, role rewards and more!",
		icon: TrendingUp,
		id: "leveling",
		label: "Leveling",
		to: "/guilds/$guildId/leveling",
	},
	{ icon: SmartToy, id: "import", label: "Import Bots", to: "/guilds/$guildId/import" },
	{
		description: "Change who gains how much experience, and where!",
		icon: RocketLaunch,
		id: "multipliers",
		label: "Multipliers",
		to: "/guilds/$guildId/multipliers",
	},
	{
		description: "Automatically assign roles to users and avoid role mentions spam!",
		icon: FormatListBulleted,
		id: "roles",
		label: "Role Management",
		to: "/guilds/$guildId/roles",
	},
	{
		description: "Configure Lurkr to automatically celebrate a milestone with you!",
		icon: Signpost,
		id: "milestones",
		label: "Milestones",
		to: "/guilds/$guildId/milestones",
	},
	{
		description:
			"How your server's member count changes over time. Lurkr records it every day at 00:00 UTC and shows each count on the day it was recorded.",
		icon: GroupAdd,
		id: "growth",
		label: "Member Growth",
		to: "/guilds/$guildId/growth",
	},
	{
		description: "Set up a list of all of your server emojis and forget about it as it updates itself!",
		icon: EmojiEmotions,
		id: "emojis",
		label: "Emoji List",
		to: "/guilds/$guildId/emojis",
	},
	{
		description: "Have Lurkr publish every message posted in your announcement channels!",
		icon: Campaign,
		id: "auto-publishing",
		label: "Auto-Publishing",
		to: "/guilds/$guildId/auto-publishing",
	},
	{
		description: "API keys that were granted access to this server. Revoking a key's access does not delete the key.",
		icon: Key,
		id: "api-keys",
		label: "API Keys",
		to: "/guilds/$guildId/api-keys",
	},
	{
		description:
			"Dangerous actions that can have irreversible consequences. Please be careful when using these options.",
		icon: Warning,
		id: "danger",
		label: "Danger Zone",
		to: "/guilds/$guildId/danger",
	},
] as const satisfies readonly DashboardSection[];

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]["id"];

export function dashboardSection(id: DashboardSectionId): DashboardSection {
	return DASHBOARD_SECTIONS.find((section) => section.id === id)!;
}
