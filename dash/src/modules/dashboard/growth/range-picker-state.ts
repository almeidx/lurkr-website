import type { DateRange } from "@heroui/react";
import { parseDate, toCalendarDate } from "@internationalized/date";
import type { DateSpan, GrowthRange, IsoDate } from "@/modules/dashboard/growth/growth.ts";

/** The range the page shows: the one chosen, the days it covers and the days a custom one stays within. */
export interface AppliedRange {
	readonly bounds: DateSpan;
	readonly range: GrowthRange;
	readonly span: DateSpan;
}

interface PickerFields {
	readonly applied: AppliedRange;
	/** React Aria keeps half-typed days and the error it showed inside the fields: a new key starts them over. */
	readonly fieldsKey: number;
	/** The same object until the days change: another one would wipe a half-typed day. */
	readonly value: DateRange | null;
}

/** What the custom range's fields hold: the applied days, days being applied, or a draft that can't be. */
export type RangePickerState =
	| (PickerFields & { readonly status: "applying"; readonly range: Extract<GrowthRange, { kind: "custom" }> })
	| (PickerFields & { readonly status: "edited"; readonly problem: "incomplete" | "out-of-bounds" | "reversed" })
	| (PickerFields & { readonly status: "following" });

type RangePickerEvent =
	| { readonly type: "applied"; readonly applied: AppliedRange }
	| { readonly type: "edited"; readonly draft: DateRange | null };

export function initialRangePickerState(applied: AppliedRange): RangePickerState {
	return { applied, fieldsKey: 0, status: "following", value: spanValue(applied.span) };
}

export function rangePickerReducer(state: RangePickerState, event: RangePickerEvent): RangePickerState {
	switch (event.type) {
		case "applied":
			return follow(state, event.applied);
		case "edited":
			return edit(state, event.draft);
	}
}

/** The applied range wins over a draft made for another one, or for other bounds. */
function follow(state: RangePickerState, applied: AppliedRange): RangePickerState {
	const isSameRange = isEqualRange(state.applied.range, applied.range) && isEqualSpan(state.applied.span, applied.span);
	const isSameBounds = isEqualSpan(state.applied.bounds, applied.bounds);
	if (isSameRange && isSameBounds) return state;

	const { fieldsKey, value } = state;
	// The fields already hold these days, and are likely still being typed in
	const isHeld = state.status === "applying" ? isEqualRange(state.range, applied.range) : isSameRange;
	if (isHeld && state.status !== "edited") return { applied, fieldsKey, status: "following", value };

	return { applied, fieldsKey: fieldsKey + 1, status: "following", value: spanValue(applied.span) };
}

function edit({ applied, fieldsKey }: RangePickerState, draft: DateRange | null): RangePickerState {
	const fields = { applied, fieldsKey, value: draft };
	if (!draft) return { ...fields, problem: "incomplete", status: "edited" };

	const { bounds, span } = applied;
	if (draft.start.compare(parseDate(bounds.from)) < 0 || draft.end.compare(parseDate(bounds.to)) > 0) {
		return { ...fields, problem: "out-of-bounds", status: "edited" };
	}
	if (draft.start.compare(draft.end) > 0) return { ...fields, problem: "reversed", status: "edited" };

	const from = toCalendarDate(draft.start).toString() as IsoDate;
	const to = toCalendarDate(draft.end).toString() as IsoDate;
	if (from === span.from && to === span.to) return { ...fields, status: "following" };
	return { ...fields, range: { from, kind: "custom", to }, status: "applying" };
}

function spanValue({ from, to }: DateSpan): DateRange | null {
	return from <= to ? { end: parseDate(to), start: parseDate(from) } : null;
}

// Compared by value: every refetch of the counts makes new objects of the same days
function isEqualSpan(a: DateSpan, b: DateSpan) {
	return a.from === b.from && a.to === b.to;
}

function isEqualRange(a: GrowthRange, b: GrowthRange) {
	if (a.kind === "custom") return b.kind === "custom" && isEqualSpan(a, b);
	return b.kind === "preset" && a.preset === b.preset;
}
