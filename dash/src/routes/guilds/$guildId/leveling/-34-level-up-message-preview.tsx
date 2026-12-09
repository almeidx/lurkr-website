import type { QueryClient } from "@tanstack/react-query";
import { getDotPath, safeParse } from "valibot";
import { embedFromValues, embedValuesSchema } from "@/components/dashboard/embed/embed-values.ts";
import {
	MessagePreview,
	PreviewSample,
	usePreviewSample,
} from "@/components/dashboard/message-preview/MessagePreview.tsx";
import {
	templateRenderQueryOptions,
	type TemplateRenderRequest,
} from "@/components/dashboard/message-preview/render.ts";
import { MAX_XP_ROLE_REWARD_LEVEL } from "@/lib/guild-config.ts";
import type { Guild } from "@/lib/guild.ts";
import type { LevelingValues } from "./-schema.ts";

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

// Asks for what the dialog opens with, as its button is reached
export function prefetchLevelUpPreview(queryClient: QueryClient, guild: Guild, values: LevelUpTemplates) {
	if (embedIssues(values).length > 0) return;

	void queryClient.prefetchQuery(templateRenderQueryOptions(guild.id, levelUpRequest(values, defaultLevel(values))));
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
