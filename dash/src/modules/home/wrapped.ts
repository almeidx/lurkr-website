import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import Cookies from "js-cookie";

// Holds the year whose notice was dismissed
const DISMISSED_COOKIE = "wrapped-dismissed";
const DISMISSED_FOR_DAYS = 90;

// Only set in the browser. Without it, a browser that refuses the cookie would show the notice again on every return to
// the home page
let yearDismissedThisVisit: number | null = null;

// The loader runs on the server for the first page and in the browser after it: both can read the cookie where they are
const isDismissed = createIsomorphicFn()
	.server((year: number) => getCookie(DISMISSED_COOKIE) === String(year))
	.client((year: number) => yearDismissedThisVisit === year || Cookies.get(DISMISSED_COOKIE) === String(year));

/**
 * The year `/wrapped` currently reports on, or `null` outside its window.
 * Mirrors the bot: available in December for that year and in January for the previous one.
 */
function getActiveWrappedYear(date: Date): number | null {
	const month = date.getUTCMonth();
	const year = date.getUTCFullYear();

	if (month === 11) {
		return year;
	}

	return month === 0 ? year - 1 : null;
}

/** The year to show the wrapped notice for, or `null` outside its window or once the visitor dismissed it. */
export function getWrappedNoticeYear() {
	const year = getActiveWrappedYear(new Date());

	return year === null || isDismissed(year) ? null : year;
}

/** Keeps that the visitor dismissed the notice of `year`. The home page's loader has to run again to take it down. */
export function dismissWrappedNotice(year: number) {
	yearDismissedThisVisit = year;
	Cookies.set(DISMISSED_COOKIE, String(year), { expires: DISMISSED_FOR_DAYS, sameSite: "lax", secure: true });
}
