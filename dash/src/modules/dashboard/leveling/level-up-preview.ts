import { getDotPath, safeParse } from "valibot";
import type { LevelingValues } from "@/modules/dashboard/leveling/schema.ts";
import { embedFromValues, embedValuesSchema } from "@/modules/dashboard/messages/embed/embed-values.ts";
import type { PreviewTemplate } from "@/modules/dashboard/messages/preview/preview-button.tsx";
import { MAX_LEVEL } from "@/modules/xp-curve/xp-curve.ts";

type LevelUpTemplates = Pick<LevelingValues, "xpMessage" | "xpMessageEmbed" | "xpRoleRewards">;

const EXAMPLE_LEVEL = 5;

/** The level up message and its embed, previewed for a level. */
export const levelUpPreview: PreviewTemplate<LevelUpTemplates> = {
	// The first level with a role reward, so that the placeholders of the rewards have something to show
	defaultSample({ xpRoleRewards }) {
		const levels = xpRoleRewards
			.map((reward) => Number.parseInt(reward.level, 10))
			.filter((level) => level >= 1 && level <= MAX_LEVEL);

		return levels.length > 0 ? Math.min(...levels) : EXAMPLE_LEVEL;
	},
	// What the form says of an embed it would not save, each under the name of its input: `fields.0.name` is "field 1 name"
	issues({ xpMessageEmbed }) {
		const { issues = [] } = safeParse(embedValuesSchema, xpMessageEmbed);

		return issues.map((issue) => {
			const input = (getDotPath(issue) ?? "embed")
				.replace(/^fields\.(\d+)/, (_, index) => `field ${Number(index) + 1}`)
				.replaceAll(/[._]/g, " ");

			return `${input}: ${issue.message}`;
		});
	},
	maxSample: MAX_LEVEL,
	request: ({ xpMessage, xpMessageEmbed }, level) => ({
		embed: embedFromValues(xpMessageEmbed),
		kind: "xp",
		level,
		message: xpMessage || null,
	}),
	sampleLabel: "Level",
};
