import { describe, expect, it } from "vitest";
import { reconcileSelection } from "@/components/form/reconcile-selection.ts";

const options = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
const pick = (...ids: string[]) => ids.map((id) => ({ id }));

describe("reconcileSelection", () => {
	it("puts a new pick after the values that were there, whatever order the list reports", () => {
		expect(reconcileSelection(pick("d", "b"), ["a", "b", "d"], options, 5)).toEqual(pick("d", "b", "a"));
	});

	it("keeps the order of the values that stay when one is taken away", () => {
		expect(reconcileSelection(pick("d", "b", "a"), ["a", "d"], options, 5)).toEqual(pick("d", "a"));
	});

	it("empties the values", () => {
		expect(reconcileSelection(pick("d", "b"), [], options, 5)).toEqual([]);
	});

	it("ignores a pick over the maximum, returning the same values", () => {
		const values = pick("a", "b");

		expect(reconcileSelection(values, ["a", "b", "c"], options, 2)).toBe(values);
	});

	it("takes a value away from more values than the maximum", () => {
		expect(reconcileSelection(pick("a", "b", "c", "d"), ["a", "c", "d"], options, 2)).toEqual(pick("a", "c", "d"));
	});

	it("ignores a pick when there are already more values than the maximum", () => {
		const values = pick("a", "b", "c");

		expect(reconcileSelection(values, ["a", "b", "c", "d"], options, 2)).toBe(values);
	});

	it("keeps a value that is no longer an option when another is picked", () => {
		expect(reconcileSelection(pick("z", "a"), ["z", "a", "b"], options, 5)).toEqual(pick("z", "a", "b"));
	});

	it("leaves out a key that is not an option", () => {
		expect(reconcileSelection(pick("a"), ["a", "z"], options, 5)).toEqual(pick("a"));
	});

	it("replaces the value of a picker of one", () => {
		expect(reconcileSelection(pick("a"), ["a", "c"], options, 1)).toEqual(pick("c"));
	});

	it("empties a picker of one when its value is taken away", () => {
		expect(reconcileSelection(pick("a"), [], options, 1)).toEqual([]);
	});

	it("picks the first value of a picker of one", () => {
		expect(reconcileSelection([], ["b"], options, 1)).toEqual(pick("b"));
	});
});
