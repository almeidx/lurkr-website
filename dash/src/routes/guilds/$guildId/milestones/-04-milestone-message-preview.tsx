import { useState } from "react";
import { MessagePreview, PreviewSample } from "@/components/dashboard/message-preview/MessagePreview.tsx";
import { mentionedUser } from "@/components/dashboard/message-preview/samples.ts";
import { SignedInUser } from "@/components/dashboard/message-preview/SignedInUser.tsx";
import type { User } from "@/lib/auth.ts";
import { DEFAULT_MILESTONES_MESSAGE, MIN_MILESTONES_INTERVAL } from "@/lib/guild-config.ts";
import type { Guild } from "@/lib/guild.ts";
import { milestoneView } from "./-milestone-message-view.ts";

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

	const view = milestoneView({ guild, milestone, user });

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
