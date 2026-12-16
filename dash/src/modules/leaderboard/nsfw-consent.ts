import Cookies from "js-cookie";

// The cookie an adult's consent to age-restricted leaderboards is kept in, and what it holds. The browser writes it and
// the leaderboard's server function reads it.
export const NSFW_CONSENT_COOKIE = "nsfw-consent";
export const NSFW_CONSENT_ACK = "aye";
const NSFW_CONSENT_DAYS = 30;

/**
 * Keeps an adult's consent to age-restricted leaderboards, in the browser. Follow it with `invalidateLeaderboards`: the
 * consent is for every age-restricted leaderboard, and each cached one was loaded without it.
 */
export function giveNsfwConsent() {
	Cookies.set(NSFW_CONSENT_COOKIE, NSFW_CONSENT_ACK, {
		expires: NSFW_CONSENT_DAYS,
		sameSite: "strict",
		secure: true,
	});
}
