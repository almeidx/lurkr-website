export const DESCRIPTION =
	"The ultimate no-paywall & featureful leveling bot. Transfer your MEE6/Amari/Polaris leaderboard to get started!";
export const BRAND_COLOR = "#ff7077";

// Where the content security policy loads images from, beside the site itself
export const IMAGE_ORIGINS = ["https://cdn.discordapp.com", "https://cdn.jsdelivr.net"];

export const MAX_WINDOW_TITLE_LENGTH = 60;

export const PUBLIC_URL = new URL(import.meta.env.VITE_URL || "https://lurkr.gg");

export const SIGN_IN_URL = "/api/auth/login";

export const AUTH_CALLBACK_PATH = "/api/auth/callback";
export const OAUTH_STATE_COOKIE = "oauthState";

export const LOGIN_FAILURE_PARAM = "login_failure";

export const TOKEN_COOKIE = "token";

const cookieDomain = import.meta.env.VITE_COOKIE_DOMAIN;

export const TOKEN_COOKIE_SCOPE = cookieDomain
	? ({ domain: cookieDomain, path: "/" } as const)
	: ({ path: "/" } as const);

export const REDIRECT_TO_COOKIE = "redirectTo";

export const COOKIE_NOTICE_COOKIE = "biscuits";
export const COOKIE_NOTICE_ACK = "aye";

export const COLOR_SCHEME_COOKIE = "theme";

export const DEFAULT_ACCENT_COLOR = "#bebebe";

export const NSFW_CONSENT_COOKIE = "nsfw-consent";
export const NSFW_CONSENT_ACK = "aye";
export const NSFW_CONSENT_DAYS = 30;

export const EMOJI_SKIN_TONE_COOKIE = "emoji-skin-tone";
