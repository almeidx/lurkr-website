import { describe, expect, it } from "vitest";
import {
	initialUndoState,
	joinsUndoStep,
	undoReducer,
	type UndoState,
} from "@/modules/dashboard/messages/editor/undo-state.ts";

const DELAY = 1000;

interface Run {
	readonly restyled?: boolean;
	readonly separate?: boolean;
	/** The text with `|` at the caret; without one, a range is selected. */
	readonly to: string;
}

interface Update {
	/** The runs of the projection in this update. None: it only moved the caret, or was undo or a composition. */
	readonly runs?: readonly Run[];
	readonly at: number;
	readonly to: string;
}

function snapshot(marked: string) {
	const caret = marked.indexOf("|");
	return { caret: caret === -1 ? null : caret, text: marked.replace("|", "") };
}

// For each update, whether it was merged into the step before it
function joined(from: string, updates: readonly Update[]) {
	let state: UndoState = initialUndoState(snapshot(from));

	return updates.map(({ at, runs = [], to }) => {
		let joins = false;

		for (const { restyled = false, separate = false, to: marked } of runs) {
			const next = snapshot(marked);
			state = undoReducer(state, { ...next, restyled, separate, type: "changed" });
			// A tag stays on the update once it is added
			joins ||= joinsUndoStep(state, next.text, at);
		}

		state = undoReducer(state, { ...snapshot(to), type: "committed", until: at + DELAY });
		return joins;
	});
}

function change(at: number, to: string, options: Omit<Run, "to"> = {}): Update {
	return { at, runs: [{ to, ...options }], to };
}

describe("undo steps", () => {
	it("keeps typing that restyles, and the character after it, in the step", () => {
		expect(
			joined("*a|", [
				change(0, "*ab|"),
				{ at: 100, runs: [{ restyled: true, to: "*ab*|" }, { to: "*ab*|" }], to: "*ab*|" },
				change(200, "*ab*c|"),
				// Lexical's history merges this one by itself
				change(300, "*ab*cd|"),
			]),
		).toEqual([false, true, true, false]);
	});

	it.each([
		["Backspace", "*a* b|", "*a* |", "*a*|", "*a|"],
		["Delete", "|xy*a*", "|y*a*", "|*a*", "|a*"],
	])("keeps deleting with %s that restyles in the step", (_key, from, first, second, third) => {
		expect(joined(from, [change(0, first), change(100, second), change(200, third, { restyled: true })])).toEqual([
			false,
			false,
			true,
		]);
	});

	it("starts a step after a pause", () => {
		const after = (at: number) => joined("*|", [change(0, "*a|"), change(at, "*a*|", { restyled: true })])[1];

		expect(after(DELAY - 1)).toBe(true);
		expect(after(DELAY)).toBe(false);
	});

	it.each([
		["typing after deleting", "*a*b|", "*a*|", "*a*c|"],
		["Delete after Backspace", "ab|*c*", "a|*c*", "a|c*"],
		["a line break", "*a|", "*ab|", "*ab\n|"],
		["deleting a line break", "*a\nb|", "*a\n|", "*a|"],
		["several characters", "*a|", "*ab|", "*abcd|"],
		["replacing a selection", "a b", "*|", "*c|"],
		["a character away from the caret", "*a|", "*ab|", "*xab|"],
	])("starts a step for %s", (_name, from, first, second) => {
		const steps = joined(from, [change(0, first, { restyled: true }), change(100, second, { restyled: true })]);

		expect(steps[1]).toBe(false);
	});

	it("starts a step after a caret move between two letters", () => {
		expect(joined("*|", [change(0, "*a|"), { at: 50, to: "*|a" }, change(100, "**|a", { restyled: true })])).toEqual([
			false,
			false,
			false,
		]);
	});

	it("keeps a pasted character, and the one typed after it, out of the steps around them", () => {
		expect(
			joined("*|", [
				change(0, "*a|"),
				change(100, "*a*|", { restyled: true, separate: true }),
				change(200, "*a*b|", { restyled: true }),
			]),
		).toEqual([false, false, false]);
	});

	it("starts a step for a code that completes, although the projection runs again on the finished token", () => {
		expect(
			joined("*a* {leve|", [
				change(0, "*a* {level|", { restyled: true }),
				{ at: 100, runs: [{ separate: true, to: "*a* {level}|" }, { to: "*a* {level}|" }], to: "*a* {level}|" },
				change(200, "*a* {level}b|", { restyled: true }),
			]),
		).toEqual([false, false, false]);
	});

	it("starts a step after an undo or a composition, which the projection does not report", () => {
		expect(joined("*|", [change(0, "*a|"), { at: 50, to: "*に|" }, change(100, "*に*|", { restyled: true })])).toEqual([
			false,
			false,
			false,
		]);
	});

	it("keeps two updates that are committed together and make one character in the step", () => {
		expect(
			joined("*|", [change(0, "*a|"), { at: 100, runs: [{ to: "*ab|" }, { restyled: true, to: "*a*|" }], to: "*a*|" }]),
		).toEqual([false, true]);
	});

	it("merges an update that leaves the text as it was, and starts a step after it", () => {
		expect(
			joined("*|", [
				change(0, "*a|"),
				{ at: 50, runs: [{ to: "*ab|" }, { to: "*a|" }], to: "*a|" },
				change(100, "*a*|", { restyled: true }),
			]),
		).toEqual([false, true, false]);
	});
});
