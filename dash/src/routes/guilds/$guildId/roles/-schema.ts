import { array, maxLength, minLength, object, picklist, pipe, string } from "valibot";
import {
	limitFor,
	MAX_AUTO_ROLE_FLAG_ROLES,
	MAX_AUTO_ROLE_FLAGS,
	MAX_AUTO_ROLE_TIMEOUT,
	MAX_MENTION_COOLDOWN_ROLES,
	MIN_AUTO_ROLE_TIMEOUT,
	MIN_MENTION_COOLDOWN,
} from "@/lib/guild-config.ts";
import type { AutoRoleFlag, GuildSettings } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { minuteInterval, snowflakeList, uniqueBy } from "@/utils/schemas.ts";
import { Time } from "@/utils/time.ts";
import { UserFlags } from "@/utils/user-flags.ts";

const userFlags = Object.values(UserFlags);

export interface RolesValues {
	autoRole: Snowflake[];
	autoRoleFlags: AutoRoleFlag[];
	/** Minutes, 0 when the roles are given right away. */
	autoRoleTimeout: number;
	/** Minutes, 0 when there is no cooldown. */
	mentionCooldown: number;
	mentionCooldownRoles: Snowflake[];
}

/** Milliseconds as the minutes of a slider, where 0 is off. */
function minutes(milliseconds: number | null): number {
	return milliseconds ? milliseconds / Time.Minutes : 0;
}

export function rolesValues(settings: GuildSettings): RolesValues {
	return {
		autoRole: settings.autoRole,
		autoRoleFlags: settings.autoRoleFlags,
		autoRoleTimeout: minutes(settings.autoRoleTimeout),
		mentionCooldown: minutes(settings.mentionCooldown),
		mentionCooldownRoles: settings.mentionCooldownRoles,
	};
}

export function rolesSchema(premium: boolean) {
	return object({
		autoRole: snowflakeList(limitFor("autoRole", premium)),
		autoRoleFlags: pipe(
			array(
				object({
					flagId: picklist(userFlags),
					id: string(),
					roleIds: pipe(snowflakeList(MAX_AUTO_ROLE_FLAG_ROLES), minLength(1, "Pick at least one role")),
				}),
			),
			maxLength(MAX_AUTO_ROLE_FLAGS),
			uniqueBy("flagId", "Another entry is for this badge"),
		),
		autoRoleTimeout: minuteInterval(MIN_AUTO_ROLE_TIMEOUT, MAX_AUTO_ROLE_TIMEOUT),
		mentionCooldown: minuteInterval(MIN_MENTION_COOLDOWN, limitFor("mentionCooldown", premium)),
		mentionCooldownRoles: snowflakeList(MAX_MENTION_COOLDOWN_ROLES),
	});
}
