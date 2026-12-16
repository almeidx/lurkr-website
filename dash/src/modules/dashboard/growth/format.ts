import type { Granularity, IsoDate } from "@/modules/dashboard/growth/growth.ts";

// One locale and UTC days, so that the server and the browser render the same text
export const LOCALE = "en-US";

export const countFormat = new Intl.NumberFormat(LOCALE);
export const changeFormat = new Intl.NumberFormat(LOCALE, { signDisplay: "exceptZero" });
export const averageFormat = new Intl.NumberFormat(LOCALE, {
	maximumFractionDigits: 1,
	minimumFractionDigits: 1,
	signDisplay: "exceptZero",
});
const percentFormat = new Intl.NumberFormat(LOCALE, {
	maximumFractionDigits: 1,
	minimumFractionDigits: 1,
	signDisplay: "exceptZero",
	style: "percent",
});

const dayFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeZone: "UTC" });

const shortDayFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", timeZone: "UTC" });

const TICK_FORMATS: Record<Granularity, Intl.DateTimeFormat> = {
	day: shortDayFormat,
	month: new Intl.DateTimeFormat(LOCALE, { month: "short", timeZone: "UTC", year: "numeric" }),
	week: shortDayFormat,
};

/** `12.3` as `+12.3%`. */
export function formatPercent(percent: number) {
	return percentFormat.format(percent / 100);
}

export function formatDay(date: IsoDate) {
	return dayFormat.format(Date.parse(date));
}

/** `Dec 1 – 7, 2026`, or one day when the span is one day. */
export function formatSpan(start: IsoDate, end: IsoDate) {
	return dayFormat.formatRange(Date.parse(start), Date.parse(end));
}

export function formatTick(date: IsoDate, granularity: Granularity) {
	return TICK_FORMATS[granularity].format(Date.parse(date));
}
