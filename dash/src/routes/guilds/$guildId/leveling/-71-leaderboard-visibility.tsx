import { Description, Label, ListBox, Select } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { LeaderboardVisibility } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export function EditLeaderboardVisibility({ defaultValue, guildId, nsfw }: EditLeaderboardVisibilityProps) {
	const initialValue =
		nsfw && defaultValue === LeaderboardVisibility.Public ? LeaderboardVisibility.MembersOnly : defaultValue;

	return (
		// `key` is required here to prevent rollback to previous setting after saving
		<LeaderboardVisibilitySelect guildId={guildId} initialValue={initialValue} key={initialValue} nsfw={nsfw} />
	);
}

function LeaderboardVisibilitySelect({ guildId, initialValue, nsfw }: LeaderboardVisibilitySelectProps) {
	const [value, setValue] = useState(initialValue);

	return (
		<div className="flex flex-col gap-2">
			<Select
				onChange={(key) => {
					if (key) setValue(key as LeaderboardVisibility);
				}}
				value={value}
				variant="secondary"
			>
				{/* Submitted from here, as the form reset that follows a save empties the select element of `Select` */}
				<input name={"leaderboardVisibility" satisfies SettingField} type="hidden" value={value} />

				<Label>
					Choose the visibility for the{" "}
					<Link
						className={linkVariants().base({ className: "underline" })}
						params={{ entry: guildId }}
						rel="noopener noreferrer"
						target="_blank"
						to="/levels/$entry"
					>
						web leaderboard
					</Link>
					:
				</Label>

				<Select.Trigger className="w-56">
					<Select.Value />
					<Select.Indicator />
				</Select.Trigger>

				<Select.Popover>
					<ListBox>
						<ListBox.Item id={LeaderboardVisibility.Public} isDisabled={nsfw} textValue="Public">
							Public
							<ListBox.ItemIndicator />
						</ListBox.Item>
						<ListBox.Item id={LeaderboardVisibility.MembersOnly} textValue="Members-only">
							Members-only
							<ListBox.ItemIndicator />
						</ListBox.Item>
						<ListBox.Item id={LeaderboardVisibility.ManagersOnly} textValue="Managers-only">
							Managers-only
							<ListBox.ItemIndicator />
						</ListBox.Item>
					</ListBox>
				</Select.Popover>
			</Select>

			<Description>{getSubtitle(value)}</Description>

			{nsfw ? (
				<Description>
					This server is flagged as age-restricted (NSFW) by Discord, so its web leaderboard cannot be public.
				</Description>
			) : null}
		</div>
	);
}

function getSubtitle(visibility: LeaderboardVisibility) {
	switch (visibility) {
		case LeaderboardVisibility.Public:
			return "Anyone can see it, including non-members and search engines.";
		case LeaderboardVisibility.MembersOnly:
			return "Only logged-in members of this server can see it. This is the default setting.";
		case LeaderboardVisibility.ManagersOnly:
			return "Only people with Manage Messages, Manage Server, or Administrator permissions can see it.";
	}
}

interface EditLeaderboardVisibilityProps {
	readonly defaultValue: LeaderboardVisibility;
	readonly guildId: Snowflake;
	readonly nsfw: boolean;
}

interface LeaderboardVisibilitySelectProps {
	readonly guildId: Snowflake;
	readonly initialValue: LeaderboardVisibility;
	readonly nsfw: boolean;
}
