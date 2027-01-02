import { parseDate } from "@internationalized/date";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addDays, GROWTH_PRESETS, type GrowthRange, resolveRange } from "@/modules/dashboard/growth/growth.ts";
import { predictTarget, upcomingTargets } from "@/modules/dashboard/growth/prediction.ts";
import {
	type AppliedRange,
	followApplied,
	initialPickerFields,
} from "@/modules/dashboard/growth/range-picker-state.ts";

// Few days, so that ranges often cover the same ones
const anySpan = fc
	.tuple(fc.nat(12), fc.nat(12))
	.map((days) => ({ from: addDays("2026-01-01", Math.min(...days)), to: addDays("2026-01-01", Math.max(...days)) }));

const anyRange: fc.Arbitrary<GrowthRange> = fc.oneof(
	fc.constantFrom(...GROWTH_PRESETS).map((preset) => ({ kind: "preset" as const, preset })),
	anySpan.map((span) => ({ kind: "custom" as const, ...span })),
);

const anyApplied: fc.Arbitrary<AppliedRange> = fc
	.record({ bounds: anySpan, range: anyRange })
	.map(({ bounds, range }) => ({ bounds, range, span: resolveRange(range, bounds) }));

const anyDraft = anySpan.map(({ from, to }) => ({ end: parseDate(to), start: parseDate(from) }));

describe("the custom range's fields", () => {
	it("show the applied days once another range or other bounds are applied, whatever was typed", async () => {
		await fc.assert(
			fc.property(anyApplied, anyDraft, anyApplied, (before, draft, applied) => {
				fc.pre(JSON.stringify(before) !== JSON.stringify(applied));
				const { value } = followApplied({ ...initialPickerFields(before), value: draft }, applied);
				const { from, to } = applied.span;

				expect(value && { from: value.start.toString(), to: value.end.toString() }).toEqual(
					from <= to ? { from, to } : null,
				);
			}),
		);
	});

	it("keep what is typed when the same range is read again", async () => {
		await fc.assert(
			fc.property(anyApplied, anyDraft, (applied, draft) => {
				const fields = { ...initialPickerFields(applied), value: draft };
				expect(followApplied(fields, structuredClone(applied))).toBe(fields);
			}),
		);
	});
});

it("never suggests a target that is already reached", async () => {
	await fc.assert(
		fc.property(fc.oneof(fc.nat(2000), fc.nat(100_000_000)), (memberCount) => {
			for (const target of upcomingTargets(memberCount)) {
				expect(predictTarget(target, memberCount, 1, "2026-01-01").kind).not.toBe("reached");
			}
		}),
	);
});
