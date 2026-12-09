import { Button, Description, Link } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { DEFAULT_MILESTONES_MESSAGE, MAX_MILESTONES_MESSAGE_LENGTH } from "@/lib/guild-config.ts";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";

// Every variable the bot replaces in the milestone message: the keys of `MILESTONE_MESSAGE_TEMPLATE`
export const milestoneMessagePlaceholders = [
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

export function MilestoneMessage({ actions, emojis, field, roles }: MilestoneMessageProps) {
	function handleReset() {
		field.handleChange(DEFAULT_MILESTONES_MESSAGE);
	}

	return (
		<div className="flex max-w-3xl flex-col gap-2">
			{/* On a phone the buttons are under the label, which would otherwise be a few words wide */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label
					htmlFor="milestonesMessage"
					id="milestonesMessage-label"
					sub={`Max. ${MAX_MILESTONES_MESSAGE_LENGTH} chars`}
				>
					Set the milestone message to say something custom…
				</Label>

				<div className="ms-auto flex shrink-0 gap-2">
					{actions}

					<Button onPress={handleReset} size="sm" variant="tertiary">
						Reset
						<RestartAlt />
					</Button>
				</div>
			</div>

			<MessageEditor
				{...fieldAria(field)}
				emojis={emojis}
				id="milestonesMessage"
				max={MAX_MILESTONES_MESSAGE_LENGTH}
				onBlur={field.handleBlur}
				placeholder="e.g. {user} is the {milestone}th member!"
				placeholders={milestoneMessagePlaceholders}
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

interface MilestoneMessageProps {
	readonly actions: ReactNode;
	readonly emojis: Emoji[];
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
