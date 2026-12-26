"use client";

import { useTheme } from "fumadocs-ui/provider/base";
import { type PropsWithChildren, type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { readThemeCookie, writeThemeCookie } from "@/theme-cookie.ts";
import { subscribeToThemeCookie } from "../../../shared/theme-cookie.ts";

// next-themes' `localStorage` copy only serves the first paint, so another tab's copy never sets the theme: it can be
// older than the cookie, which has its own event
function ignoreStoredTheme(event: StorageEvent) {
	if (event.key === "theme") event.stopImmediatePropagation();
}

/** Keeps next-themes on the cookie's theme, and writes the cookie when the theme is chosen in this page. */
export function ThemeCookie({ children }: PropsWithChildren): ReactNode {
	const { setTheme, theme } = useTheme();
	// The theme the cookie last held: one that differs from it was chosen in this page
	const cookieTheme = useRef(theme);

	useEffect(() => {
		if (theme === cookieTheme.current) return;
		if (theme === "dark" || theme === "light" || theme === "system") writeThemeCookie(theme);
		// Read back, because a browser that blocks cookies keeps none: the choice then lasts as long as the page
		cookieTheme.current = readThemeCookie();
	}, [theme]);

	const followCookie = useEffectEvent(() => {
		const saved = readThemeCookie();
		if (saved === cookieTheme.current) return;
		cookieTheme.current = saved;
		setTheme(saved);
	});

	useEffect(() => {
		// Without `localStorage`, the first theme is next-themes' default instead of the cookie's
		followCookie();
		// Once, not again for each theme as `setTheme` would have it: taking off the page's only listener loses the changes that
		// are on their way to it
		return subscribeToThemeCookie(() => followCookie());
	}, []);

	useEffect(() => {
		// Capturing, to run before next-themes' own listener
		addEventListener("storage", ignoreStoredTheme, true);
		return () => removeEventListener("storage", ignoreStoredTheme, true);
	}, []);

	return children;
}
