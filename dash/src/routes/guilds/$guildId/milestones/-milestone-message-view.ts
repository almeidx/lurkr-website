import { guildSamples, type SampleUser, userSamples } from "@/components/dashboard/message-preview/samples.ts";
import type { Guild } from "@/lib/guild.ts";
import { type TemplateView, templateView } from "@/utils/message-template.ts";
import { milestoneMessagePlaceholders } from "./-milestone-message-placeholders.ts";

// The values the bot renders a milestone message with: `MILESTONE_MESSAGE_TEMPLATE` in its `templates.ts`
export function milestoneView({ guild, milestone, user }: MilestoneContext): TemplateView {
	return templateView(
		milestoneMessagePlaceholders,
		{
			...userSamples(user),
			...guildSamples(guild),
			// The server has as many members as the milestone it reaches
			"{guild.member_count}": String(milestone),
			"{guild.memberCount}": String(milestone),
			"{milestone}": milestone.toLocaleString("en"),
		},
		{ milestone },
	);
}

interface MilestoneContext {
	readonly guild: Pick<Guild, "icon" | "id" | "name">;
	readonly milestone: number;
	readonly user: SampleUser | null;
}
