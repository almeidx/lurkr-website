import { guildSamples, type SampleUser, userSamples } from "@/components/dashboard/message-preview/samples.ts";
import type { Guild, Role } from "@/lib/guild.ts";
import { type TemplateView, templateView } from "@/utils/message-template.ts";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";

// The values the bot renders a level up message with: `XP_MESSAGE_TEMPLATE` in its `templates.ts`
export function levelUpView({ guild, level, roleRewards, user, xp }: LevelUpContext): TemplateView {
	const rewardNames = roleRewards.map((role) => role.name).join(", ");

	return templateView(
		levelUpMessagePlaceholders,
		{
			...userSamples(user),
			...guildSamples(guild),
			"{level}": level.toLocaleString("en"),
			"{roleRewardMentions}": roleRewards.map((role) => `<@&${role.id}>`).join(", "),
			"{roleRewardNames}": rewardNames,
			"{roleRewards}": rewardNames,
			"{xp}": xp.toLocaleString("en"),
		},
		{ level },
	);
}

interface LevelUpContext {
	readonly guild: Pick<Guild, "icon" | "id" | "name">;
	readonly level: number;
	// The role rewards the user gains at the level
	readonly roleRewards: readonly Pick<Role, "id" | "name">[];
	readonly user: SampleUser | null;
	// The total XP of the user
	readonly xp: number;
}
