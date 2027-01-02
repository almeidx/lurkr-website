import type { Snowflake } from "@/utils/snowflake.ts";

export interface GetMilestonesResponse {
	milestones: ReachedMilestone[];
	/** 0 when no milestone matches. */
	pageCount: number;
	/** The milestones that match, across every page. */
	total: number;
}

export interface ReachedMilestone {
	/** The member count that was reached. */
	count: number;
	/** `null` for a milestone reached before Lurkr recorded dates. */
	date: string | null;
	/** `null` when Lurkr has no profile stored for the member. */
	user: MilestoneUser | null;
	/** The member who joined on the milestone. */
	userId: Snowflake;
}

export interface MilestoneUser {
	avatar: string | null;
	discriminator: string;
	globalName: string | null;
	username: string;
}
