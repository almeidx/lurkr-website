import { DISCORD_CDN_ORIGIN } from "@/utils/discord-cdn.ts";

export const DESCRIPTION =
	"The ultimate no-paywall & featureful leveling bot. Transfer your MEE6/Amari/Polaris leaderboard to get started!";

export const BRAND_COLOR = "#ff7077";

export const PUBLIC_URL = new URL(import.meta.env.VITE_URL || "https://lurkr.gg");

/**
 * Where the site loads images from, beside itself: Discord's icons, avatars and emojis, and the Twemoji images
 * `vite/emoji.ts` links. The content security policy allows these and no other.
 */
export const IMAGE_ORIGINS = [DISCORD_CDN_ORIGIN, "https://cdn.jsdelivr.net"];
