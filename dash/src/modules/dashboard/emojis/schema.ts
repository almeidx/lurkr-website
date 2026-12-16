import { boolean, object } from "valibot";
import type { GuildSettings } from "@/modules/dashboard/api-types.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { snowflake } from "@/utils/schemas.ts";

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
