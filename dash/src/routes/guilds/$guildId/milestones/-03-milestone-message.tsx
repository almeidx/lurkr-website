import { Button, Description, Link } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { DEFAULT_MILESTONES_MESSAGE, MAX_MILESTONES_MESSAGE_LENGTH } from "@/lib/guild-config.ts";
import type { Emoji, Role } from "@/lib/guild.ts";
import { milestoneMessagePlaceholders } from "./-milestone-message-placeholders.ts";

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
