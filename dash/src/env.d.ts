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
	// The character, its names with a space between them, and the character with the lightest skin tone if it has
	// skin tones
	export type DatasetEmoji = readonly [emoji: string, names: string, toned?: string];

	const categories: readonly (readonly [name: string, emojis: readonly DatasetEmoji[]])[];
	export default categories;
}

declare module "virtual:twemoji" {
	// The address the images are under, with a slash at its end
	export const base: string;
	// Each the source of what goes inside a character class, or of an alternation for the flags
	export const emojiPresentation: string;
	export const flags: string;
	export const joinedSequences: string;
	export const modifierBases: string;
	export const textPresentation: string;
}
