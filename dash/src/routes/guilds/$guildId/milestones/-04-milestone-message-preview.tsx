import { useState } from "react";
import { MessagePreview, PreviewSample } from "@/components/dashboard/message-preview/MessagePreview.tsx";
import {
	guildSamples,
	mentionedUser,
	SignedInUser,
	userSamples,
} from "@/components/dashboard/message-preview/samples.tsx";
import type { User } from "@/lib/auth.ts";
import { DEFAULT_MILESTONES_MESSAGE, MIN_MILESTONES_INTERVAL } from "@/lib/guild-config.ts";
import type { Guild } from "@/lib/guild.ts";
import { templateView } from "@/utils/message-template.ts";
import { milestoneMessagePlaceholders } from "./-03-milestone-message.tsx";

export function MilestoneMessagePreview(props: MilestoneMessagePreviewProps) {
	return <SignedInUser>{(user) => <Preview {...props} user={user} />}</SignedInUser>;
}

function Preview({ content, guild, interval, user }: MilestoneMessagePreviewProps & { readonly user: User | null }) {
	// The first milestone the server reaches
	const typedInterval = Number.parseInt(interval, 10);
	const firstMilestone = typedInterval >= 1 ? typedInterval : MIN_MILESTONES_INTERVAL;
	const [sample, setSample] = useState(String(firstMilestone));
	const typedMilestone = Number.parseInt(sample, 10);
	const milestone = typedMilestone >= 1 ? typedMilestone : firstMilestone;

	const view = templateView(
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

	return (
		// The bot posts its default message when there is none
		<MessagePreview
			channels={guild.channels}
			content={content || DEFAULT_MILESTONES_MESSAGE}
			roles={guild.roles}
			user={mentionedUser(user)}
			view={view}
		>
			<PreviewSample label="Milestone" setValue={setSample} value={sample} />
		</MessagePreview>
	);
}

interface MilestoneMessagePreviewProps {
	readonly content: string;
	readonly guild: Guild;
	// As typed in the form
	readonly interval: string;
}
