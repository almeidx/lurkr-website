import type { QueryClient } from "@tanstack/react-query";
import { getDotPath, safeParse } from "valibot";
import type { Guild } from "@/modules/dashboard/api-types.ts";
import type { LevelingValues } from "@/modules/dashboard/leveling/schema.ts";
import { MAX_XP_ROLE_REWARD_LEVEL } from "@/modules/dashboard/limits.ts";
import { embedFromValues, embedValuesSchema } from "@/modules/dashboard/messages/embed/embed-values.ts";
import {
	MessagePreview,
	PreviewSample,
	usePreviewSample,
} from "@/modules/dashboard/messages/preview/message-preview.tsx";
import { prefetchTemplateRender, type TemplateRenderRequest } from "@/modules/dashboard/messages/preview/render.ts";

type LevelUpTemplates = Pick<LevelingValues, "xpMessage" | "xpMessageEmbed" | "xpRoleRewards">;

const EXAMPLE_LEVEL = 5;

// The first level with a role reward, so that the placeholders of the rewards have something to show
function defaultLevel({ xpRoleRewards }: LevelUpTemplates) {
	const levels = xpRoleRewards
		.map((reward) => Number.parseInt(reward.level, 10))
		.filter((level) => level >= 1 && level <= MAX_XP_ROLE_REWARD_LEVEL);

	return levels.length > 0 ? Math.min(...levels) : EXAMPLE_LEVEL;
}

function levelUpRequest({ xpMessage, xpMessageEmbed }: LevelUpTemplates, level: number): TemplateRenderRequest {
	return { embed: embedFromValues(xpMessageEmbed), kind: "xp", level, message: xpMessage || null };
}

// What the form says of an embed it would not save, each under the name of its input: `fields.0.name` is "field 1 name"
function embedIssues({ xpMessageEmbed }: LevelUpTemplates) {
	const { issues = [] } = safeParse(embedValuesSchema, xpMessageEmbed);

	return issues.map((issue) => {
		const input = (getDotPath(issue) ?? "embed")
			.replace(/^fields\.(\d+)/, (_, index) => `field ${Number(index) + 1}`)
			.replaceAll(/[._]/g, " ");

		return `${input}: ${issue.message}`;
	});
}

export function prefetchLevelUpPreview(queryClient: QueryClient, guild: Guild, values: LevelUpTemplates) {
	if (embedIssues(values).length > 0) return;

	prefetchTemplateRender(queryClient, guild.id, levelUpRequest(values, defaultLevel(values)));
}

export function LevelUpMessagePreview({ guild, values }: LevelUpMessagePreviewProps) {
	const [level, sample, setSample] = usePreviewSample(defaultLevel(values), MAX_XP_ROLE_REWARD_LEVEL);

	return (
		<MessagePreview
			channels={guild.channels}
			guildId={guild.id}
			issues={embedIssues(values)}
			request={levelUpRequest(values, level)}
			roles={guild.roles}
		>
			<PreviewSample label="Level" max={MAX_XP_ROLE_REWARD_LEVEL} setValue={setSample} value={sample} />
		</MessagePreview>
	);
}

interface LevelUpMessagePreviewProps {
	readonly guild: Guild;
	// The form's values, saved or not
	readonly values: LevelUpTemplates;
}
