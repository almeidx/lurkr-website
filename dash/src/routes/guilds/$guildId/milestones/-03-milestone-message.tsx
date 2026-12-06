import { Button, Description, Link } from "@heroui/react";
import { useState } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { MessagePreview, PreviewSample } from "@/components/dashboard/message-preview/MessagePreview.tsx";
import {
	guildSamples,
	mentionedUser,
	SignedInUser,
	userSamples,
} from "@/components/dashboard/message-preview/samples.tsx";
import type { User } from "@/lib/auth.ts";
import {
	DEFAULT_MILESTONES_MESSAGE,
	MAX_MILESTONES_MESSAGE_LENGTH,
	MIN_MILESTONES_MESSAGE_LENGTH,
} from "@/lib/guild-config.ts";
import type { Guild } from "@/lib/guild.ts";
import { templateView } from "@/utils/message-template.ts";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";

// Every variable the bot replaces in the milestone message: the keys of `MILESTONE_MESSAGE_TEMPLATE`
const placeholders = [
	{ description: "A mention of the user", example: "@user", name: "{user}" },
	{ description: "The user's tag", example: "user, or user#0001 for a bot", name: "{user.tag}" },
	{ description: "The user's username", example: "user", name: "{user.username}" },
	{ description: "The user's discriminator", example: "0, or 0001 for a bot", name: "{user.discriminator}" },
	{ description: "The user's ID", example: "1234567890123456789", name: "{user.id}" },
	{ description: "The server's name", example: "Server name", name: "{guild}" },
	{ description: "The server's name", example: "Server name", name: "{guild.name}" },
	{ description: "The server's ID", example: "1234567890123456789", name: "{guild.id}" },
	{ description: "The number of members in the server", example: "10000", name: "{guild.memberCount}" },
	{
		description: "The number of members in the server, by its older name",
		example: "10000",
		name: "{guild.member_count}",
	},
	{ description: "The milestone reached", example: "10,000", name: "{milestone}" },
] satisfies MessagePlaceholder[];

export function MilestoneMessage({ defaultValue, guild, interval }: MilestoneMessageProps) {
	const [value, setValue] = useState(defaultValue ?? "");

	function handleReset() {
		setValue(DEFAULT_MILESTONES_MESSAGE);
	}

	return (
		// The preview is under the message where the page is narrow, and beside it where there is room
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-x-6">
			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between gap-2">
					<Label
						htmlFor="milestonesMessage"
						id="milestonesMessage-label"
						sub={`Max. ${MAX_MILESTONES_MESSAGE_LENGTH} chars`}
					>
						Set the milestone message to say something custom…
					</Label>

					<Button className="shrink-0" onPress={handleReset} size="sm" variant="tertiary">
						Reset
						<RestartAlt />
					</Button>
				</div>

				<MessageEditor
					emojis={guild.emojis}
					id="milestonesMessage"
					max={MAX_MILESTONES_MESSAGE_LENGTH}
					min={MIN_MILESTONES_MESSAGE_LENGTH}
					placeholder="e.g. {user} is the {milestone}th member!"
					placeholders={placeholders}
					roles={guild.roles}
					setValue={setValue}
					value={value}
				/>

				<Description>
					Wrap text in <code>{"{#milestone.1000}…{/milestone.1000}"}</code> to show it only at 1,000 members.{" "}
					<Link
						className="text-xs underline"
						href="/docs/guides/automatically-controlled-member-milestones#conditional-variables"
						rel="noopener noreferrer"
						target="_blank"
					>
						Learn more
					</Link>
				</Description>
			</div>

			<SignedInUser>
				{(user) => (
					// The bot posts its default message when there is none
					<Preview content={value || DEFAULT_MILESTONES_MESSAGE} guild={guild} interval={interval} user={user} />
				)}
			</SignedInUser>
		</div>
	);
}

function Preview({ content, guild, interval, user }: PreviewProps) {
	// The first milestone the server reaches
	const [sample, setSample] = useState(String(interval));
	const typedMilestone = Number.parseInt(sample, 10);
	const milestone = typedMilestone >= 1 ? typedMilestone : interval;

	const view = templateView(
		placeholders,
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
		<MessagePreview content={content} roles={guild.roles} user={mentionedUser(user)} view={view}>
			<PreviewSample label="Milestone" setValue={setSample} value={sample} />
		</MessagePreview>
	);
}

interface MilestoneMessageProps {
	readonly defaultValue: string | null;
	readonly guild: Guild;
	readonly interval: number;
}

interface PreviewProps extends Pick<MilestoneMessageProps, "guild" | "interval"> {
	readonly content: string;
	readonly user: User | null;
}
