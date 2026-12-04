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

// Blocking script in `<head>` that replaces the fallback before the first paint
export const SYSTEM_COLOR_SCHEME_SCRIPT = `document.documentElement.className=matchMedia("${DARK_QUERY}").matches?"dark":"light"`;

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

export function persistColorSchemePreference(preference: ColorSchemePreference) {
	if (preference === "system") {
		Cookies.remove(COLOR_SCHEME_COOKIE);
	} else {
		// Lax, not strict: the server has to see it when a link on another site opens the dashboard
		Cookies.set(COLOR_SCHEME_COOKIE, preference, { expires: 365, sameSite: "lax", secure: true });
	}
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
