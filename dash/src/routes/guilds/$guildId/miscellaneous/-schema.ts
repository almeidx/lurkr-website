import { boolean, object } from "valibot";
import { limitFor } from "@/lib/guild-config.ts";
import type { GuildSettings } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { snowflakeList } from "@/utils/schemas.ts";

export interface MiscellaneousValues {
	autoPublishChannels: Snowflake[];
	storeCounts: boolean;
}

export function miscellaneousValues(settings: GuildSettings): MiscellaneousValues {
	return { autoPublishChannels: settings.autoPublishChannels, storeCounts: settings.storeCounts };
}

export function miscellaneousSchema(premium: boolean) {
	return object({
		autoPublishChannels: snowflakeList(limitFor("autoPublishChannels", premium)),
		storeCounts: boolean(),
	});
}
