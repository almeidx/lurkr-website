"use server";

import { saveSettings } from "@/app/guilds/[guildId]/settings.ts";
import type { SaveResult } from "@/lib/guild.ts";
import { rolesSchema } from "./schema.ts";

export async function update(guildId: string, premium: boolean, _previousState: SaveResult | null, form: FormData) {
	return saveSettings(guildId, rolesSchema(premium), form);
}
