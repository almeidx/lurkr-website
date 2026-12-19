import type { GuildOverview } from "@/modules/dashboard/overview/api-types.ts";
import type { DashboardSectionId } from "@/modules/dashboard/sections.ts";

/** One system of the overview: set up (`success`), or not, with what is wrong as its `description`. */
export type OverviewStatus = {
	readonly name: string;
	/** The page of the dashboard that sets it up. */
	readonly section: DashboardSectionId;
} & (Problem | { readonly description?: undefined; readonly type: "success" });

interface Problem {
	readonly description: string;
	readonly type: "disabled" | "error" | "warning";
}

const DISABLED: Problem = { description: "The system is disabled", type: "disabled" };

type OverviewItems = {
	readonly [K in keyof GuildOverview]: {
		readonly name: string;
		readonly section: DashboardSectionId;
		readonly problems: Record<Exclude<GuildOverview[K], "OK">, Problem>;
	};
};

// oxlint-disable-next-line sort-keys -- the key order is the display order
const OVERVIEW_ITEMS: OverviewItems = {
	autoPublishChannels: { name: "Auto-Publishing Channels", problems: { DISABLED }, section: "auto-publishing" },
	autoRole: { name: "On Join Roles", problems: { DISABLED }, section: "roles" },
	autoRoleFlags: { name: "On Join Roles For Badges", problems: { DISABLED }, section: "roles" },
	emojiList: {
		name: "Emoji List Channel",
		problems: {
			DISABLED,
			NO_CHANNEL: { description: "The emoji list channel is not set", type: "warning" },
			SET_BUT_DISABLED: { description: "The channel is set but the system is disabled", type: "error" },
		},
		section: "emojis",
	},
	mentionCooldown: {
		name: "Role Mention Cooldown Roles",
		problems: { DISABLED, NO_ROLES: { description: "No roles are set", type: "warning" } },
		section: "roles",
	},
	milestonesChannel: {
		name: "Milestone Channel",
		problems: { DISABLED, NO_CHANNEL: { description: "The milestone channel is not set", type: "warning" } },
		section: "milestones",
	},
	milestonesRoles: { name: "Milestone Roles", problems: { DISABLED }, section: "milestones" },
	storeCounts: {
		name: "Member Count Tracking",
		problems: {
			DISABLED,
			NOT_ENOUGH_MEMBERS: {
				description: "System is enabled but your server does not have enough members",
				type: "error",
			},
		},
		section: "growth",
	},
	topXpRole: {
		name: "Daily Top Leveling Role",
		problems: {
			DISABLED,
			SET_BUT_DISABLED: {
				description: "The Top Leveling Role is set but the leveling system is disabled",
				type: "error",
			},
		},
		section: "leveling",
	},
	xpAnnounceOnlyXpRoles: {
		name: "Only Announce Level-Ups Together",
		problems: {
			DISABLED: { description: "The option is disabled", type: "disabled" },
			NO_XP_ROLE_REWARDS: { description: "No roles are set", type: "warning" },
		},
		section: "leveling",
	},
	xpAnnouncementChannel: { name: "Level Up Message Channel", problems: { DISABLED }, section: "leveling" },
	xpChannels: {
		name: "Leveling Channels",
		problems: {
			DISABLED,
			WHITELIST_EMPTY: {
				description:
					"The Leveling Channel Mode is set to whitelist but there are no channels set. This means users cannot gain experience anywhere",
				type: "warning",
			},
		},
		section: "leveling",
	},
	xpRoleRewards: { name: "Leveling Role Rewards", problems: { DISABLED }, section: "leveling" },
};

/** How many items the overview lists, for its skeleton. */
export const OVERVIEW_ITEM_COUNT = Object.keys(OVERVIEW_ITEMS).length;

export function resolveOverviewStatuses(overview: GuildOverview): OverviewStatus[] {
	return Object.entries(OVERVIEW_ITEMS).map(([key, { name, problems, section }]) => {
		const problem = (problems as Partial<Record<string, Problem>>)[overview[key as keyof GuildOverview]];
		return problem ? { name, section, ...problem } : { name, section, type: "success" };
	});
}
