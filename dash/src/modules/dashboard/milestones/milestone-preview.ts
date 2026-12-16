import type { PreviewTemplate } from "@/modules/dashboard/messages/preview/preview-template.ts";
import { MIN_MILESTONES_INTERVAL } from "@/modules/dashboard/milestones/limits.ts";
import type { MilestonesValues } from "@/modules/dashboard/milestones/schema.ts";

type MilestoneTemplates = Pick<MilestonesValues, "milestonesInterval" | "milestonesMessage">;

/** The milestone message, previewed for a milestone. */
export const milestonePreview: PreviewTemplate<MilestoneTemplates> = {
	// The first milestone the server reaches
	defaultSample({ milestonesInterval }) {
		const interval = Number.parseInt(milestonesInterval, 10);
		return interval >= 1 ? interval : MIN_MILESTONES_INTERVAL;
	},
	request: ({ milestonesMessage }, milestone) => ({ kind: "milestone", message: milestonesMessage || null, milestone }),
	sampleLabel: "Milestone",
};
