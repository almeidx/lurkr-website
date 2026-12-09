import { Button, Description, Link } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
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
	MIN_MILESTONES_INTERVAL,
} from "@/lib/guild-config.ts";
import type { Emoji, Guild, Role } from "@/lib/guild.ts";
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

export function MilestoneMessage({ emojis, field, roles }: MilestoneMessageProps) {
	function handleReset() {
		field.handleChange(DEFAULT_MILESTONES_MESSAGE);
	}

	return (
		<div className="flex max-w-3xl flex-col gap-2">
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
				{...fieldAria(field)}
				emojis={emojis}
				id="milestonesMessage"
				max={MAX_MILESTONES_MESSAGE_LENGTH}
				onBlur={field.handleBlur}
				placeholder="e.g. {user} is the {milestone}th member!"
				placeholders={placeholders}
				roles={roles}
				setValue={field.handleChange}
				value={field.state.value}
			/>

			<FieldError field={field} />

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
	);
}

export function MilestoneMessagePreview(props: MilestoneMessagePreviewProps) {
	return <SignedInUser>{(user) => <Preview {...props} user={user} />}</SignedInUser>;
}

function Preview({ content, guild, interval, user }: MilestoneMessagePreviewProps & { readonly user: User | null }) {
	// The first milestone the server reaches
	const firstMilestone = Number.parseInt(interval, 10) >= 1 ? Number.parseInt(interval, 10) : MIN_MILESTONES_INTERVAL;
	const [sample, setSample] = useState(String(firstMilestone));
	const typedMilestone = Number.parseInt(sample, 10);
	const milestone = typedMilestone >= 1 ? typedMilestone : firstMilestone;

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
		// The bot posts its default message when there is none
		<MessagePreview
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
	/** As typed in the form. */
	readonly interval: string;
}

interface MilestoneMessageProps {
	readonly emojis: Emoji[];
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
