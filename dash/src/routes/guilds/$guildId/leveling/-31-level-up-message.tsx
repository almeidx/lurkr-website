import { Button, Description, Link } from "@heroui/react";
import { useState } from "react";
import RestartAlt from "~icons/material-symbols/restart-alt";
import { EmbedStateContext, useEmbedState } from "@/components/dashboard/embed/embed-state.ts";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { DEFAULT_XP_MESSAGE, MAX_XP_MESSAGE_LENGTH, MIN_XP_MESSAGE_LENGTH } from "@/lib/guild-config.ts";
import type { Embed, Guild, XpRoleReward } from "@/lib/guild.ts";
import { LevelUpMessageEmbed } from "./-32-level-up-message-embed.tsx";
import { LevelUpMessagePreview } from "./-34-level-up-message-preview.tsx";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";

export function LevelUpMessage({ defaultEmbed, defaultValue, guild, roleRewards }: LevelUpMessageProps) {
	const [value, setValue] = useState(defaultValue ?? "");
	const embed = useEmbedState(defaultEmbed);

	function handleReset() {
		setValue(DEFAULT_XP_MESSAGE);
	}

	return (
		// The preview is under the message where the page is narrow, and beside both editors where there is room
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-rows-[auto_1fr] xl:gap-x-6">
			<div className="flex flex-col gap-2">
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
					emojis={guild.emojis}
					id="xpMessage"
					max={MAX_XP_MESSAGE_LENGTH}
					min={MIN_XP_MESSAGE_LENGTH}
					placeholder="e.g. {user} has leveled up to **level {level}**!"
					placeholders={levelUpMessagePlaceholders}
					roles={guild.roles}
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

			<LevelUpMessagePreview content={value} embed={embed.value} guild={guild} roleRewards={roleRewards} />

			<EmbedStateContext value={embed}>
				<LevelUpMessageEmbed emojis={guild.emojis} roles={guild.roles} />
			</EmbedStateContext>
		</div>
	);
}

interface LevelUpMessageProps {
	readonly defaultEmbed: Embed | null;
	readonly defaultValue: string | null;
	readonly guild: Guild;
	readonly roleRewards: XpRoleReward[];
}
