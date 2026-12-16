export const WRAPPED_NOTICE_COOKIE = "wrapped-dismissed";

/**
 * The year `/wrapped` currently reports on, or `null` outside its window.
 * Mirrors the bot: available in December for that year and in January for the previous one.
 */
export function getActiveWrappedYear(date: Date): number | null {
	const month = date.getUTCMonth();
	const year = date.getUTCFullYear();

	if (month === 11) {
		return year;
	}

	return month === 0 ? year - 1 : null;
}
