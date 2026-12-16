import { object } from "valibot";
import type { GuildSettings } from "@/modules/dashboard/api-types.ts";
import { limitFor } from "@/modules/dashboard/limits.ts";
import { snowflakeList } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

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
