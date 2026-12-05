import type { GenericSchema, InferInput } from "valibot";
import type { emojisSchema } from "@/routes/guilds/$guildId/emojis/-schema.ts";
import type { importBotDataSchema } from "@/routes/guilds/$guildId/import/-schema.ts";
import type { levelingSchema } from "@/routes/guilds/$guildId/leveling/-schema.ts";
import type { milestonesSchema } from "@/routes/guilds/$guildId/milestones/-schema.ts";
import type { miscellaneousSchema } from "@/routes/guilds/$guildId/miscellaneous/-schema.ts";
import type { multipliersSchema } from "@/routes/guilds/$guildId/multipliers/-schema.ts";
import type { rolesSchema } from "@/routes/guilds/$guildId/roles/-schema.ts";

type FieldsOf<Schema extends GenericSchema | ((premium: boolean) => GenericSchema)> = keyof InferInput<
	Schema extends GenericSchema ? Schema : ReturnType<Extract<Schema, (premium: boolean) => GenericSchema>>
>;

export type SettingField =
	| FieldsOf<typeof emojisSchema>
	| FieldsOf<typeof importBotDataSchema>
	| FieldsOf<typeof levelingSchema>
	| FieldsOf<typeof milestonesSchema>
	| FieldsOf<typeof miscellaneousSchema>
	| FieldsOf<typeof multipliersSchema>
	| FieldsOf<typeof rolesSchema>;

// The embed builder's own inputs are submitted too, beside `xpMessageEmbed`, under names no schema reads
export type EmbedBuilderField = `embed-${string}`;
