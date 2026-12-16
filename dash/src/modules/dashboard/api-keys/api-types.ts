import type { ApiKeyPermission } from "@/modules/profile/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface GuildApiKey {
	/** When the key was granted access to this guild. */
	accessGrantedAt: string;
	createdAt: string;
	id: string;
	lastUsedAt: string | null;
	name: string;
	permission: ApiKeyPermission;
	/** The key's owner. */
	userId: Snowflake;
}
