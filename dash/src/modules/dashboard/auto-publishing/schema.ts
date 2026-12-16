import { object } from "valibot";
import type { GuildSettings } from "@/modules/dashboard/api-types.ts";
import { limitFor } from "@/modules/dashboard/limits.ts";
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
