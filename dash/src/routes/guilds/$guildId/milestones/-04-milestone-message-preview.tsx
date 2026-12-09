import type { QueryClient } from "@tanstack/react-query";
import {
	MessagePreview,
	PreviewSample,
	usePreviewSample,
} from "@/components/dashboard/message-preview/MessagePreview.tsx";
import {
	templateRenderQueryOptions,
	type TemplateRenderRequest,
} from "@/components/dashboard/message-preview/render.ts";
import { MIN_MILESTONES_INTERVAL } from "@/lib/guild-config.ts";
import type { Guild } from "@/lib/guild.ts";
import type { MilestonesValues } from "./-schema.ts";

type MilestoneTemplates = Pick<MilestonesValues, "milestonesInterval" | "milestonesMessage">;

// The first milestone the server reaches
function firstMilestone({ milestonesInterval }: MilestoneTemplates) {
	const interval = Number.parseInt(milestonesInterval, 10);
	return interval >= 1 ? interval : MIN_MILESTONES_INTERVAL;
}

function milestoneRequest({ milestonesMessage }: MilestoneTemplates, milestone: number): TemplateRenderRequest {
	return { kind: "milestone", message: milestonesMessage || null, milestone };
}

// Asks for what the dialog opens with, as its button is reached
export function prefetchMilestonePreview(queryClient: QueryClient, guild: Guild, values: MilestoneTemplates) {
	void queryClient.prefetchQuery(
		templateRenderQueryOptions(guild.id, milestoneRequest(values, firstMilestone(values))),
	);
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
