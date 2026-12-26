import type { DateRange } from "@heroui/react";
import { parseDate } from "@internationalized/date";
import type { DateSpan, GrowthRange } from "@/modules/dashboard/growth/growth.ts";

/** The range the page shows: the one chosen, the days it covers and the days a custom one stays within. */
export interface AppliedRange {
	readonly bounds: DateSpan;
	readonly range: GrowthRange;
	readonly span: DateSpan;
}

export interface PickerFields {
	/** The range that was applied when `value` was put in the fields. */
	readonly applied: AppliedRange;
	/** React Aria keeps half-typed days and the error it showed inside the fields: a new key starts them over. */
	readonly key: number;
	/** The applied days, or a draft. The same object until they change: another one would wipe a half-typed day. */
	readonly value: DateRange | null;
}

export function initialPickerFields(applied: AppliedRange): PickerFields {
	return { applied, key: 0, value: spanValue(applied.span) };
}

/** The fields once `applied` is the page's range. It wins over a draft made for another range, or for other bounds. */
export function followApplied(fields: PickerFields, applied: AppliedRange): PickerFields {
	const { bounds, range, span } = fields.applied;
	if (isEqualSpan(bounds, applied.bounds) && isEqualRange(range, applied.range) && isEqualSpan(span, applied.span)) {
		return fields;
	}

	const value = spanValue(applied.span);
	// A custom range is typed in the fields, which then hold it already and keep the focus. A preset starts them over
	// even on the same days, since a half-typed day doesn't show in `value`.
	if (applied.range.kind === "custom" && isEqualValue(fields.value, value)) return { ...fields, applied };

	return { applied, key: fields.key + 1, value };
}

function spanValue({ from, to }: DateSpan): DateRange | null {
	return from <= to ? { end: parseDate(to), start: parseDate(from) } : null;
}

function isEqualValue(a: DateRange | null, b: DateRange | null) {
	return a === b || (a !== null && b !== null && a.start.compare(b.start) === 0 && a.end.compare(b.end) === 0);
}

// Compared by value: every refetch of the counts makes new objects of the same days
function isEqualSpan(a: DateSpan, b: DateSpan) {
	return a.from === b.from && a.to === b.to;
}

function isEqualRange(a: GrowthRange, b: GrowthRange) {
	if (a.kind === "custom") return b.kind === "custom" && isEqualSpan(a, b);
	return b.kind === "preset" && a.preset === b.preset;
}
