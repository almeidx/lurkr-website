import type { Snowflake } from "@/utils/snowflake.ts";

export interface User {
	avatar: string | null;
	accentColour: string | null;
	backgroundBlacklistedUntil: string | null;
	discriminator: string;
	hasBackground: boolean;
	globalName: string | null;
	id: Snowflake;
	locale: string | null;
	premium: PremiumTier;
	premiumGuild: {
		id: Snowflake;
		icon: string | null;
		name: string;
	} | null;
	username: string;
}

export const PremiumTier = {
	Basic: "Basic",
	Guild: "Guild",
	None: "None",
} as const;

export type PremiumTier = (typeof PremiumTier)[keyof typeof PremiumTier];

/** One of the signed-in user's servers. */
export interface UserGuild {
	botIn: boolean;
	icon: string | null;
	id: Snowflake;
	name: string;
}
