import { boolean, object } from "valibot";
import type { GuildSettings } from "@/modules/dashboard/api-types.ts";
import { snowflake } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface EmojisValues {
	emojiList: boolean;
	emojiListChannel: Snowflake | null;
}

export function emojisValues(settings: GuildSettings): EmojisValues {
	return { emojiList: settings.emojiList, emojiListChannel: settings.emojiListChannel };
}

export function emojisSchema() {
	return object({
		emojiList: boolean(),
		emojiListChannel: snowflake,
	});
}
