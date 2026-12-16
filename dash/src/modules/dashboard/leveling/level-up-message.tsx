import { Button, Description, Link } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Emoji, Role } from "@/modules/dashboard/api-types.ts";
import { levelUpMessagePlaceholders } from "@/modules/dashboard/leveling/level-up-message-placeholders.ts";
import { DEFAULT_XP_MESSAGE, MAX_XP_MESSAGE_LENGTH } from "@/modules/dashboard/limits.ts";
import { MessageEditor } from "@/modules/dashboard/messages/editor/message-editor.tsx";

export function LevelUpMessage({ actions, emojis, field, roles }: LevelUpMessageProps) {
	return (
		<div className="flex max-w-3xl flex-col gap-2">
			{/* On a phone the buttons are under the label, which would otherwise be a few words wide */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label
					htmlFor="xpMessage"
					id="xpMessage-label"
					sub={`Max. ${MAX_XP_MESSAGE_LENGTH.toLocaleString("en")} chars`}
				>
					Set the level up message to say something custom…
				</Label>

				<div className="ms-auto flex shrink-0 gap-2">
					{actions}

					<Button
						className="shrink-0"
						onPress={() => field.handleChange(DEFAULT_XP_MESSAGE)}
						size="sm"
						variant="tertiary"
					>
						Reset
						<RestartAlt />
					</Button>
				</div>
			</div>

			<MessageEditor
				{...fieldAria(field)}
				emojis={emojis}
				id="xpMessage"
				max={MAX_XP_MESSAGE_LENGTH}
				onBlur={field.handleBlur}
				placeholder="e.g. {user} has leveled up to **level {level}**!"
				placeholders={levelUpMessagePlaceholders}
				roles={roles}
				setValue={field.handleChange}
				value={field.state.value}
			/>

			<FieldError field={field} />

			<Description>
				Wrap text in <code>{"{#level.10}…{/level.10}"}</code> to show it only at level 10, here or in the embed.{" "}
				<Link
					className="text-xs underline"
					href="/docs/guides/customize-level-up-messages#conditional-variables"
					rel="noopener noreferrer"
					target="_blank"
				>
					Learn more
				</Link>
			</Description>
		</div>
	);
}

interface LevelUpMessageProps {
	readonly actions: ReactNode;
	readonly emojis: Emoji[];
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
