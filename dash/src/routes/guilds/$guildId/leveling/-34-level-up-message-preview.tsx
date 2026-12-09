import { useState } from "react";
import { MessagePreview, PreviewSample } from "@/components/dashboard/message-preview/MessagePreview.tsx";
import {
	guildSamples,
	mentionedUser,
	SignedInUser,
	userSamples,
} from "@/components/dashboard/message-preview/samples.tsx";
import type { User } from "@/lib/auth.ts";
import type { Embed, Guild } from "@/lib/guild.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { templateView } from "@/utils/message-template.ts";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";
import type { RoleRewardValues } from "./-schema.ts";

const EXAMPLE_LEVEL = 5;

export function LevelUpMessagePreview(props: LevelUpMessagePreviewProps) {
	return <SignedInUser>{(user) => <Preview {...props} user={user} />}</SignedInUser>;
}

function Preview({
	content,
	embed,
	guild,
	roleRewards,
	user,
}: LevelUpMessagePreviewProps & { readonly user: User | null }) {
	// The first level with a role reward, so that the placeholders of the rewards have something to show
	const rewardLevels = roleRewards.map((reward) => Number.parseInt(reward.level, 10)).filter((level) => level >= 1);
	const defaultLevel = rewardLevels.length > 0 ? Math.min(...rewardLevels) : EXAMPLE_LEVEL;
	const [sample, setSample] = useState(String(defaultLevel));
	const typedLevel = Number.parseInt(sample, 10);
	const level = typedLevel >= 1 ? typedLevel : defaultLevel;

	const rewards = roleRewards
		.filter((reward) => Number.parseInt(reward.level, 10) === level)
		.flatMap((reward) => reward.roleIds)
		.flatMap((roleId) => guild.roles.find((role) => role.id === roleId) ?? []);
	const rewardNames = rewards.map((role) => role.name).join(", ");

	const view = templateView(
		levelUpMessagePlaceholders,
		{
			...userSamples(user),
			...guildSamples(guild),
			"{guild.icon}": guildIcon(guild.id, guild.icon) ?? "",
			"{level}": level.toLocaleString("en"),
			"{roleRewardMentions}": rewards.map((role) => `<@&${role.id}>`).join(", "),
			"{roleRewardNames}": rewardNames,
			"{roleRewards}": rewardNames,
		},
		{ level },
	);

	return (
		<MessagePreview
			className="xl:col-start-2 xl:row-span-2 xl:row-start-1"
			content={content}
			embed={embed}
			roles={guild.roles}
			user={mentionedUser(user)}
			view={view}
		>
			<PreviewSample label="Level" setValue={setSample} value={sample} />
		</MessagePreview>
	);
}

interface LevelUpMessagePreviewProps {
	readonly content: string;
	readonly embed: Embed | null;
	readonly guild: Guild;
	readonly roleRewards: readonly RoleRewardValues[];
}
