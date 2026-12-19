import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";
import ArrowDownToSquare from "~icons/gravity-ui/arrow-down-to-square";
import ChartLineArrowUp from "~icons/gravity-ui/chart-line-arrow-up";
import FaceSmile from "~icons/gravity-ui/face-smile";
import Flag from "~icons/gravity-ui/flag";
import Key from "~icons/gravity-ui/key";
import LayoutCells from "~icons/gravity-ui/layout-cells";
import MathOperations from "~icons/gravity-ui/math-operations";
import Megaphone from "~icons/gravity-ui/megaphone";
import PersonPlus from "~icons/gravity-ui/person-plus";
import PersonsLock from "~icons/gravity-ui/persons-lock";
import TriangleExclamation from "~icons/gravity-ui/triangle-exclamation";

/** The parts the sections are listed in, in their order. A new section goes in the one that tells what it is about. */
export const DASHBOARD_GROUPS = ["Levels", "Members", "Server"] as const;

interface DashboardSection {
	/** Left out for the overview, which is about every group. */
	readonly group?: (typeof DASHBOARD_GROUPS)[number];
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly id: string;
	/** The section's name, in the menus and as its page's title. */
	readonly label: string;
	/** The section's route, to link to with a `guildId` param. */
	readonly to: Extract<LinkProps["to"], `/guilds/$guildId${string}`>;
}

/** The pages of a guild's dashboard, in the order of its menus. */
export const DASHBOARD_SECTIONS = [
	{ icon: LayoutCells, id: "overview", label: "Overview", to: "/guilds/$guildId" },
	{ group: "Levels", icon: ChartLineArrowUp, id: "leveling", label: "Leveling", to: "/guilds/$guildId/leveling" },
	{
		group: "Levels",
		icon: MathOperations,
		id: "multipliers",
		label: "Multipliers",
		to: "/guilds/$guildId/multipliers",
	},
	{ group: "Levels", icon: ArrowDownToSquare, id: "import", label: "Import Bots", to: "/guilds/$guildId/import" },
	{ group: "Members", icon: PersonsLock, id: "roles", label: "Role Management", to: "/guilds/$guildId/roles" },
	{ group: "Members", icon: Flag, id: "milestones", label: "Milestones", to: "/guilds/$guildId/milestones" },
	{ group: "Members", icon: PersonPlus, id: "growth", label: "Member Growth", to: "/guilds/$guildId/growth" },
	{ group: "Server", icon: FaceSmile, id: "emojis", label: "Emoji List", to: "/guilds/$guildId/emojis" },
	{
		group: "Server",
		icon: Megaphone,
		id: "auto-publishing",
		label: "Auto-Publishing",
		to: "/guilds/$guildId/auto-publishing",
	},
	{ group: "Server", icon: Key, id: "api-keys", label: "API Keys", to: "/guilds/$guildId/api-keys" },
	{ group: "Server", icon: TriangleExclamation, id: "danger", label: "Danger Zone", to: "/guilds/$guildId/danger" },
] as const satisfies readonly DashboardSection[];

/** The sections as the menus list them: the overview, then each group under its name. */
export const DASHBOARD_MENU = [undefined, ...DASHBOARD_GROUPS].map((name) => ({
	name,
	sections: DASHBOARD_SECTIONS.filter((section: DashboardSection) => section.group === name),
}));

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]["id"];

export function dashboardSection(id: DashboardSectionId): DashboardSection {
	return DASHBOARD_SECTIONS.find((section) => section.id === id)!;
}
