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
	const categories: readonly (readonly [
		name: string,
		emojis: readonly (readonly [emoji: string, ...names: string[]])[],
	])[];
	export default categories;
}
