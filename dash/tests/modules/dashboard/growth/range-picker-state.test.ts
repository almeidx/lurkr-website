import { parseDate } from "@internationalized/date";
import { describe, expect, it } from "vitest";
import type { IsoDate } from "@/modules/dashboard/growth/growth.ts";
import {
	type AppliedRange,
	initialRangePickerState,
	rangePickerReducer,
	type RangePickerState,
} from "@/modules/dashboard/growth/range-picker-state.ts";

const bounds = { from: "2026-01-01", to: "2026-03-31" } as const;
const allTime: AppliedRange = { bounds, range: { kind: "preset", preset: "all" }, span: bounds };

function custom(from: IsoDate, to: IsoDate): AppliedRange {
	return { bounds, range: { from, kind: "custom", to }, span: { from, to } };
}

function type(state: RangePickerState, from: string, to: string) {
	return rangePickerReducer(state, { draft: { end: parseDate(to), start: parseDate(from) }, type: "edited" });
}

function apply(state: RangePickerState, applied: AppliedRange) {
	return rangePickerReducer(state, { applied, type: "applied" });
}

function days({ value }: RangePickerState) {
	return value && `${value.start.toString()} ${value.end.toString()}`;
}

describe("rangePickerReducer", () => {
	const following = initialRangePickerState(allTime);

	it.each([
		["2025-12-31", "2026-02-01", "out-of-bounds"],
		["2026-02-01", "2026-04-01", "out-of-bounds"],
		["0002-02-01", "2026-02-01", "out-of-bounds"],
		["2026-02-02", "2026-02-01", "reversed"],
	])("keeps %s to %s in the fields without applying it", (from, to, problem) => {
		const state = type(following, from, to);

		expect(state).toMatchObject({ problem, status: "edited" });
		expect(days(state)).toBe(`${from} ${to}`);
	});

	it("applies a range that touches both bounds, or one single day", () => {
		const state = initialRangePickerState(custom("2026-02-01", "2026-02-10"));

		expect(type(state, "2026-01-01", "2026-03-31")).toMatchObject({
			range: { from: "2026-01-01", kind: "custom", to: "2026-03-31" },
			status: "applying",
		});
		expect(type(state, "2026-02-01", "2026-02-01")).toMatchObject({ status: "applying" });
	});

	it("does not replace a preset by a custom range when its own days are typed back", () => {
		const draft = type(following, "2026-01-01", "2099-03-31");
		expect(type(draft, "2026-01-01", "2026-03-31").status).toBe("following");
	});

	it("keeps the fields as they are when the counts are read again", () => {
		const refetched = structuredClone(allTime);
		const draft = type(following, "2026-01-01", "2099-03-31");

		expect(apply(following, refetched)).toBe(following);
		expect(apply(draft, refetched)).toBe(draft);
	});

	it("keeps the fields mounted, and the focus in them, when the days typed in them are applied", () => {
		const applying = type(following, "2026-02-01", "2026-02-10");
		const applied = apply(applying, custom("2026-02-01", "2026-02-10"));

		expect(applied).toMatchObject({ fieldsKey: applying.fieldsKey, status: "following" });
		expect(applied.value).toBe(applying.value);
	});

	it("drops a draft when another preset is chosen, even one of the same days", () => {
		const draft = type(following, "2026-01-01", "2099-03-31");
		const state = apply(draft, { ...allTime, range: { kind: "preset", preset: "90d" } });

		expect(state.status).toBe("following");
		expect(days(state)).toBe("2026-01-01 2026-03-31");
		expect(state.fieldsKey).not.toBe(draft.fieldsKey);
	});

	it("starts the fields over on another preset, which may hold a day that is only half typed", () => {
		const state = apply(following, { ...allTime, range: { kind: "preset", preset: "90d" } });
		expect(state.fieldsKey).not.toBe(following.fieldsKey);
	});

	it("drops a draft when the bounds move, and only then, for a custom range that stays the same", () => {
		const applied = custom("2026-02-01", "2026-02-10");
		const nextDay = { ...applied, bounds: { ...bounds, to: "2026-04-01" as const } };
		const state = initialRangePickerState(applied);

		expect(days(apply(type(state, "2026-02-01", "2026-04-01"), nextDay))).toBe("2026-02-01 2026-02-10");
		expect(apply(state, nextDay)).toMatchObject({ fieldsKey: state.fieldsKey, status: "following" });
		expect(type(apply(state, nextDay), "2026-02-01", "2026-04-01").status).toBe("applying");
	});

	it("has empty fields for a range outside the recorded days, and tells them from an unfinished draft", () => {
		const outside = initialRangePickerState({
			bounds,
			range: { from: "2020-01-01", kind: "custom", to: "2020-01-31" },
			span: { from: "2026-01-01", to: "2020-01-31" },
		});

		expect(outside).toMatchObject({ status: "following", value: null });
		expect(rangePickerReducer(outside, { draft: null, type: "edited" })).toMatchObject({
			problem: "incomplete",
			status: "edited",
		});
	});
});
