import Cookies from "js-cookie";
import { createContext, use, useSyncExternalStore } from "react";
import { COLOR_SCHEME_COOKIE } from "@/utils/constants.ts";

export type ColorSchemePreference = "dark" | "light" | "system";

export type ColorScheme = Exclude<ColorSchemePreference, "system">;

export function parseColorSchemePreference(value: string | undefined): ColorSchemePreference {
	return value === "dark" || value === "light" ? value : "system";
}

// The server cannot know the system's scheme: it renders this one, which stays without JavaScript
const SYSTEM_FALLBACK: ColorScheme = "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Blocking script in `<head>` that applies the scheme before the first paint. It reads the cookie itself rather than
 * trusting the server-rendered class, which is stale when the browser shows a cached copy of the page (e.g. on Back
 * after the docs changed the scheme), and replaces the fallback for the "system" preference.
 */
export const COLOR_SCHEME_SCRIPT = `document.documentElement.className=/(?:^|;\\s*)${COLOR_SCHEME_COOKIE}=(dark|light)(?:;|$)/.exec(document.cookie)?.[1]??(matchMedia("${DARK_QUERY}").matches?"dark":"light")`;

function readColorSchemePreference(): ColorSchemePreference {
	return parseColorSchemePreference(Cookies.get(COLOR_SCHEME_COOKIE));
}

const preferenceListeners = new Set<() => void>();

// `pageshow` also fires for a page restored from the back/forward cache, which may predate a change made in the docs
function subscribeToColorSchemePreference(onChange: () => void) {
	preferenceListeners.add(onChange);
	addEventListener("pageshow", onChange);
	return () => {
		preferenceListeners.delete(onChange);
		removeEventListener("pageshow", onChange);
	};
}

/**
 * The preference saved in the cookie. The server renders the one it was sent, and the client re-reads the cookie on
 * hydration, because a cached copy of the page can be older than the cookie.
 */
export function useColorSchemePreference(serverPreference: ColorSchemePreference) {
	return useSyncExternalStore(subscribeToColorSchemePreference, readColorSchemePreference, () => serverPreference);
}

function subscribeToSystemColorScheme(onChange: () => void) {
	const query = matchMedia(DARK_QUERY);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
}

function getSystemColorScheme(): ColorScheme {
	return matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function useResolvedColorScheme(preference: ColorSchemePreference): ColorScheme {
	const system = useSyncExternalStore(subscribeToSystemColorScheme, getSystemColorScheme, () => SYSTEM_FALLBACK);
	return preference === "system" ? system : preference;
}

export function setColorSchemePreference(preference: ColorSchemePreference) {
	if (preference === "system") {
		Cookies.remove(COLOR_SCHEME_COOKIE);
	} else {
		// Lax, not strict: the server has to see it when a link on another site opens the dashboard
		Cookies.set(COLOR_SCHEME_COOKIE, preference, { expires: 365, sameSite: "lax", secure: true });
	}

	for (const listener of preferenceListeners) listener();
}

interface ColorSchemeContextValue {
	readonly colorScheme: ColorScheme;
	readonly preference: ColorSchemePreference;
	setPreference(preference: ColorSchemePreference): void;
}

export const ColorSchemeContext = createContext<ColorSchemeContextValue | null>(null);

export function useColorScheme() {
	const value = use(ColorSchemeContext);
	if (!value) throw new Error("useColorScheme must be used inside the root document");
	return value;
}
