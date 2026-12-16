import type { QueryClient } from "@tanstack/react-query";
import type { Guild } from "@/modules/dashboard/api-types.ts";
import {
	MessagePreview,
	PreviewSample,
	usePreviewSample,
} from "@/modules/dashboard/messages/preview/message-preview.tsx";
import { prefetchTemplateRender, type TemplateRenderRequest } from "@/modules/dashboard/messages/preview/render.ts";
import { MIN_MILESTONES_INTERVAL } from "@/modules/dashboard/milestones/limits.ts";
import type { MilestonesValues } from "@/modules/dashboard/milestones/schema.ts";

type MilestoneTemplates = Pick<MilestonesValues, "milestonesInterval" | "milestonesMessage">;

// The first milestone the server reaches
function firstMilestone({ milestonesInterval }: MilestoneTemplates) {
	const interval = Number.parseInt(milestonesInterval, 10);
	return interval >= 1 ? interval : MIN_MILESTONES_INTERVAL;
}

function milestoneRequest({ milestonesMessage }: MilestoneTemplates, milestone: number): TemplateRenderRequest {
	return { kind: "milestone", message: milestonesMessage || null, milestone };
}

export function prefetchMilestonePreview(queryClient: QueryClient, guild: Guild, values: MilestoneTemplates) {
	prefetchTemplateRender(queryClient, guild.id, milestoneRequest(values, firstMilestone(values)));
}

export function MilestoneMessagePreview({ guild, values }: MilestoneMessagePreviewProps) {
	const [milestone, sample, setSample] = usePreviewSample(firstMilestone(values));

	return (
		<MessagePreview
			channels={guild.channels}
			guildId={guild.id}
			request={milestoneRequest(values, milestone)}
			roles={guild.roles}
		>
			<PreviewSample label="Milestone" setValue={setSample} value={sample} />
		</MessagePreview>
	);
}

interface MilestoneMessagePreviewProps {
	readonly guild: Guild;
	// The form's values, saved or not
	readonly values: MilestoneTemplates;
}
