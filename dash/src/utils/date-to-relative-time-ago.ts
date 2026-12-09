import { Time } from "./time.ts";

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

function getRtf(locale: string) {
	return rtfCache.getOrInsertComputed(locale, () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" }));
}

// Adapted from https://stackoverflow.com/a/62029040/11252146
export function dateToRelativeTimeAgo(timestamp: Date, locale: string) {
	const offset = timestamp.getTime() - Date.now();
	const distance = Math.abs(offset);
	const sign = offset < 0 ? -1 : 1;

	const rtf = getRtf(locale);

	if (distance < Time.Minutes) {
		return rtf.format(sign * Math.floor(distance / Time.Seconds), "seconds");
	}

	if (distance < Time.Hours) {
		return rtf.format(sign * Math.floor(distance / Time.Minutes), "minutes");
	}

	if (distance < Time.Days) {
		return rtf.format(sign * Math.floor(distance / Time.Hours), "hours");
	}

	if (distance < Time.Months) {
		return rtf.format(sign * Math.floor(distance / Time.Days), "days");
	}

	if (distance < Time.Years) {
		return rtf.format(sign * Math.floor(distance / Time.Months), "months");
	}

	return rtf.format(sign * Math.floor(distance / Time.Years), "years");
}
