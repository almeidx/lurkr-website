"use client";

import { useTheme } from "fumadocs-ui/provider/base";
import { type PropsWithChildren, type ReactNode, useEffect, useRef } from "react";
import { readThemeCookie, writeThemeCookie } from "@/theme-cookie.ts";

export function ThemeCookie({ children }: PropsWithChildren): ReactNode {
	const { setTheme, theme } = useTheme();
	// Only changes are written: without `localStorage`, the first theme is next-themes' default instead of the cookie's
	const writtenTheme = useRef(theme);

	useEffect(() => {
		if (theme === writtenTheme.current) return;
		writtenTheme.current = theme;
		if (theme === "dark" || theme === "light" || theme === "system") writeThemeCookie(theme);
	}, [theme]);

	useEffect(() => {
		// A page restored from the back/forward cache missed changes made on the dashboard
		const onPageShow = (event: PageTransitionEvent) => {
			if (event.persisted) setTheme(readThemeCookie());
		};
		addEventListener("pageshow", onPageShow);
		return () => removeEventListener("pageshow", onPageShow);
	}, [setTheme]);

	return children;
}
