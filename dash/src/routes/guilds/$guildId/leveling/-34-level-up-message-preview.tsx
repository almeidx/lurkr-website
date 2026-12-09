import { useState } from "react";
import { MessagePreview, PreviewSample } from "@/components/dashboard/message-preview/MessagePreview.tsx";
import { mentionedUser } from "@/components/dashboard/message-preview/samples.ts";
import { SignedInUser } from "@/components/dashboard/message-preview/SignedInUser.tsx";
import type { User } from "@/lib/auth.ts";
import type { Embed, Guild } from "@/lib/guild.ts";
import { xpForLevel } from "@/lib/xp-curve.ts";
import { levelUpView } from "./-level-up-message-view.ts";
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
	xpCurve,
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

	// The user has just reached the level: the XP it takes
	const view = levelUpView({ guild, level, roleRewards: rewards, user, xp: xpForLevel(xpCurve, level) || 0 });

	return (
		<MessagePreview
			channels={guild.channels}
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
	readonly xpCurve: readonly number[];
}
