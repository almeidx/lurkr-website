import { object } from "valibot";
import { snowflake, toggle } from "@/utils/schemas.ts";

export const emojisSchema = object({
	emojiList: toggle,
	emojiListChannel: snowflake,
});
