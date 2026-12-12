import type { Guild } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import type { RoleReward } from "./-03-role-reward.tsx";
import type { Multiplier } from "./-04-multiplier.tsx";

export interface GetLevelsResponse {
	guild: Omit<Guild, "channels" | "emojis" | "roles">;
	isManager: boolean;
	vanity: string | null;
	levels: Level[];
	multipliers: Multiplier[];
	roleRewards: RoleReward[];
	/** The guild's XP curve: `xpCurve[i]` is the coefficient of `level^i`. */
	xpCurve: number[];
	xpGainInterval: number;
	xpGlobalMultiplier: number;
	xpPerMessageMax: number;
	xpPerMessageMin: number;
}

interface Level {
	readonly level: number;
	readonly messageCount: number;
	readonly nextLevelXp: number;
	readonly progress: number;
	readonly rank: number;
	readonly user: {
		accentColour: `#${string}` | null;
		avatar: string | null;
		discriminator: string;
		username: string;
	};
	readonly userId: Snowflake;
	readonly xp: number;
}
