import { object } from "valibot";
import { limitFor } from "@/lib/guild-config.ts";
import type { GuildSettings } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { snowflakeList } from "@/utils/schemas.ts";

export interface AutoPublishingValues {
	autoPublishChannels: Snowflake[];
}

export function autoPublishingValues(settings: GuildSettings): AutoPublishingValues {
	return { autoPublishChannels: settings.autoPublishChannels };
}

export function autoPublishingSchema(premium: boolean) {
	return object({
		autoPublishChannels: snowflakeList(limitFor("autoPublishChannels", premium)),
	});
}
