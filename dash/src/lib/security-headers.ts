import { DISCORD_CDN_ORIGIN } from "@/utils/discord-cdn.ts";

/**
 * Where the content security policy loads images from, beside the site itself: Discord's icons, avatars and emojis, and
 * the Twemoji images `vite/emoji.ts` links.
 */
export const IMAGE_ORIGINS = [DISCORD_CDN_ORIGIN, "https://cdn.jsdelivr.net"];

export const SECURITY_HEADERS = {
	"Cross-Origin-Opener-Policy": "same-origin-allow-popups",
	"Cross-Origin-Resource-Policy": "same-origin",
	"Permissions-Policy":
		"accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"Strict-Transport-Security": "max-age=63072000",
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
};

const apiDomain = import.meta.env.VITE_API_URL?.split("://")[1] ?? "";
const apiSrc = apiDomain ? `${import.meta.env.DEV ? "http" : "https"}://${apiDomain}/` : "";

let missingBucketDomainWarned = false;

export function contentSecurityPolicy(nonce: string) {
	const bucketDomain = process.env.BACKGROUNDS_BUCKET_DOMAIN;
	if (!bucketDomain && !missingBucketDomainWarned) {
		missingBucketDomainWarned = true;
		console.warn("BACKGROUNDS_BUCKET_DOMAIN environment variable is not set. Backgrounds will not be visible.");
	}

	return [
		"default-src 'self'",
		// `wasm-unsafe-eval` lets the message preview compile Discord's markdown parser, and nothing be evaluated from text
		`script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval' https://static.cloudflareinsights.com`,
		"style-src 'self' 'unsafe-inline'",
		`img-src 'self' ${IMAGE_ORIGINS.join(" ")} ${bucketDomain ? `https://${bucketDomain} ` : ""}blob: data:`,
		"font-src 'self'",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		`connect-src 'self' ${apiSrc}`.trimEnd(),
		"frame-ancestors 'none'",
	].join("; ");
}
