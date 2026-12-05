export type ThemePreference = "dark" | "light" | "system";

// The dashboard's colour scheme cookie (`dash/src/lib/color-scheme.ts`); without it, the scheme follows the system
const THEME_COOKIE_PATTERN = /(?:^|;\s*)theme=(dark|light)(?:;|$)/;

// Blocking script in `<head>`: next-themes reads its default `localStorage` key before the first paint
export const THEME_COOKIE_SCRIPT = `try{localStorage.setItem("theme",${THEME_COOKIE_PATTERN}.exec(document.cookie)?.[1]??"system")}catch{}`;

export function readThemeCookie(): ThemePreference {
	const value = THEME_COOKIE_PATTERN.exec(document.cookie)?.[1];
	return value === "dark" || value === "light" ? value : "system";
}

export function writeThemeCookie(preference: ThemePreference) {
	// The dashboard's attributes, so either site replaces the other's cookie
	// oxlint-disable-next-line unicorn/no-document-cookie
	document.cookie =
		preference === "system"
			? "theme=; path=/; max-age=0; samesite=lax; secure"
			: `theme=${preference}; path=/; max-age=31536000; samesite=lax; secure`;
}
