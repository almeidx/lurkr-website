import { parseDate } from "@internationalized/date";
import { describe, expect, it } from "vitest";
import type { IsoDate } from "@/modules/dashboard/growth/growth.ts";
import {
	type AppliedRange,
	followApplied,
	initialPickerFields,
	type PickerFields,
} from "@/modules/dashboard/growth/range-picker-state.ts";

const bounds = { from: "2026-01-01", to: "2026-03-31" } as const;
const allTime: AppliedRange = { bounds, range: { kind: "preset", preset: "all" }, span: bounds };
const ninetyDays: AppliedRange = { ...allTime, range: { kind: "preset", preset: "90d" } };

function custom(from: IsoDate, to: IsoDate): AppliedRange {
	return { bounds, range: { from, kind: "custom", to }, span: { from, to } };
}

function type(fields: PickerFields, from: string, to: string): PickerFields {
	return { ...fields, value: { end: parseDate(to), start: parseDate(from) } };
}

function days({ value }: PickerFields) {
	return value && `${value.start.toString()} ${value.end.toString()}`;
}

describe("followApplied", () => {
	const fields = initialPickerFields(allTime);

	it("keeps the fields as they are when the counts are read again", () => {
		const refetched = structuredClone(allTime);
		const draft = type(fields, "2026-01-01", "2099-03-31");

		expect(followApplied(fields, refetched)).toBe(fields);
		expect(followApplied(draft, refetched)).toBe(draft);
	});

	it("keeps the fields mounted, and the focus in them, when the days typed in them are applied", () => {
		const typed = type(fields, "2026-02-01", "2026-02-10");
		const followed = followApplied(typed, custom("2026-02-01", "2026-02-10"));

		expect(followed.key).toBe(typed.key);
		expect(followed.value).toBe(typed.value);
	});

	it("keeps a draft typed after a custom range was applied", () => {
		const applied = custom("2026-02-01", "2026-02-10");
		const followed = followApplied(type(fields, "2026-02-01", "2026-02-10"), applied);
		const draft = type(followed, "2026-02-01", "2099-02-10");

		expect(followApplied(draft, applied)).toBe(draft);
	});

	it("drops a draft when another preset is chosen, even one of the same days", () => {
		const draft = type(fields, "2026-01-01", "2099-03-31");
		const followed = followApplied(draft, ninetyDays);

		expect(days(followed)).toBe("2026-01-01 2026-03-31");
		expect(followed.key).not.toBe(draft.key);
	});

	it("starts the fields over on another preset, which may hold a day that is only half typed", () => {
		expect(followApplied(fields, ninetyDays).key).not.toBe(fields.key);
	});

	it("drops a draft when another custom range is applied, or only one of its days differs", () => {
		const draft = type(fields, "2026-02-01", "2026-02-10");

		expect(days(followApplied(draft, custom("2026-02-02", "2026-02-10")))).toBe("2026-02-02 2026-02-10");
		expect(days(followApplied(draft, custom("2026-02-01", "2026-02-11")))).toBe("2026-02-01 2026-02-11");
	});

	it("drops a draft when the bounds move, and only then, for a custom range that stays the same", () => {
		const applied = custom("2026-02-01", "2026-02-10");
		const nextDay = { ...applied, bounds: { ...bounds, to: "2026-04-01" as const } };
		const held = initialPickerFields(applied);

		expect(days(followApplied(type(held, "2026-02-01", "2026-04-01"), nextDay))).toBe("2026-02-01 2026-02-10");
		expect(followApplied(held, nextDay).key).toBe(held.key);
	});

	it("empties the fields for a range outside the recorded days", () => {
		const outside = { ...custom("2020-01-01", "2020-01-31"), span: { from: bounds.from, to: "2020-01-31" as const } };
		expect(followApplied(fields, outside).value).toBeNull();
	});
});
