/// <reference types="@almeidx/version-check-vite/virtual" />

interface ImportMetaEnv {
	readonly VITE_API_URL?: string;
	readonly VITE_COOKIE_DOMAIN?: string;
	readonly VITE_DISCORD_CLIENT_ID?: string;
	readonly VITE_ENVIRONMENT?: string;
	readonly VITE_GOOGLE_SITE_VERIFICATION?: string;
	readonly VITE_URL?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}

declare module "virtual:emoji-data" {
	// The character, its names with a space between them, the character with the lightest skin tone if it has skin
	// tones, and the version of Emoji it came with if that is a recent one
	export type DatasetEmoji = readonly [emoji: string, names: string, toned?: string | 0, version?: number];

	const categories: readonly (readonly [name: string, emojis: readonly DatasetEmoji[]])[];
	export default categories;
}
