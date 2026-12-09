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

// core-js ships no types, and its polyfills are imported for their side effect only
declare module "core-js/actual/*";

declare module "virtual:emoji-data" {
	// `names` are separated by spaces; `toned` is the emoji with the lightest skin tone, when it has skin tones
	const categories: readonly (readonly [
		name: string,
		emojis: readonly (readonly [emoji: string, names: string, toned?: string])[],
	])[];
	export default categories;
}

declare module "virtual:twemoji" {
	export const base: string;
	export const emojiPresentation: string;
	export const flags: string;
	export const joinedSequences: string;
	export const modifierBases: string;
	export const textPresentation: string;
}
