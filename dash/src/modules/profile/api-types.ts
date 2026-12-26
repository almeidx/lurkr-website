import type { Snowflake } from "@/utils/snowflake.ts";

export const ApiKeyPermission = {
	Read: "Read",
	Write: "Write",
} as const;

export type ApiKeyPermission = (typeof ApiKeyPermission)[keyof typeof ApiKeyPermission];

export interface ApiKey {
	id: string;
	name: string;
	createdAt: string;
	expiresAt: string | null;
	permission: ApiKeyPermission;
	lastUsedAt: string | null;
	guildAccess: {
		createdAt: string;
		guildId: Snowflake;
	}[];
}

export interface NewApiKey {
	/** Never, when left out. */
	expiresAt?: string;
	name: string;
	permission: ApiKeyPermission;
}

export interface CreatedApiKey {
	id: string;
	/** The key itself, which the API only tells once. */
	key: string;
}

export type UserBackground =
	| { readonly status: "set"; readonly url: string }
	| { readonly status: "none" }
	| { readonly status: "blacklisted"; readonly until: string }
	/** The API did not say whether there is one. */
	| { readonly status: "unreadable" };
