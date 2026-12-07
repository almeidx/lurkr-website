import { Button, Description, Link } from "@heroui/react";
import { useState } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { DEFAULT_XP_MESSAGE, MAX_XP_MESSAGE_LENGTH, MIN_XP_MESSAGE_LENGTH } from "@/lib/guild-config.ts";
import type { Emoji, Role } from "@/lib/guild.ts";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";

export function LevelUpMessage({ defaultValue, emojis, roles }: LevelUpMessageProps) {
	const [value, setValue] = useState(defaultValue ?? "");

	function handleReset() {
		setValue(DEFAULT_XP_MESSAGE);
	}

	return (
		<div className="flex max-w-3xl flex-col gap-2">
			<div className="flex items-center justify-between gap-2">
				<Label
					htmlFor="xpMessage"
					id="xpMessage-label"
					sub={`Max. ${MAX_XP_MESSAGE_LENGTH.toLocaleString("en")} chars`}
				>
					Set the level up message to say something custom…
				</Label>

				<Button className="shrink-0" onPress={handleReset} size="sm" variant="tertiary">
					Reset
					<RestartAlt />
				</Button>
			</div>

			<MessageEditor
				emojis={emojis}
				id="xpMessage"
				max={MAX_XP_MESSAGE_LENGTH}
				min={MIN_XP_MESSAGE_LENGTH}
				name="xpMessage"
				placeholder="e.g. {user} has leveled up to **level {level}**!"
				placeholders={levelUpMessagePlaceholders}
				roles={roles}
				setValue={setValue}
				value={value}
			/>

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
	readonly defaultValue: string | null;
	readonly emojis: Emoji[];
	readonly roles: Role[];
}
