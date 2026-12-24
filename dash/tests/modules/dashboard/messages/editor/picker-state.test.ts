import { describe, expect, it } from "vitest";
import {
	initialPickerState,
	move,
	type PickerEvent,
	pickerReducer,
	type Position,
} from "@/modules/dashboard/messages/editor/picker-state.ts";

function after(...events: PickerEvent[]) {
	return events.reduce(pickerReducer, initialPickerState);
}

function at(section: number, index: number): Position {
	return { index, section };
}

describe("picker state", () => {
	it("gives left and right back to the text on a new query, from the first result", () => {
		const state = after(
			{ query: "hea", type: "typed" },
			{ position: at(0, 8), type: "moved" },
			{ query: "hear", type: "typed" },
		);

		expect(state).toEqual({ position: at(0, 0), query: "hear", status: "text" });
	});

	it("moves in the grid once the query is cleared", () => {
		expect(after({ query: "h", type: "typed" }, { query: "", type: "typed" }).status).toBe("grid");
	});

	it("goes into the grid with a key even where the key leads nowhere", () => {
		expect(after({ query: "h", type: "typed" }, { position: at(0, 0), type: "moved" }).status).toBe("grid");
	});

	it("keeps left and right where they are when the pointer moves", () => {
		const typed = after({ query: "h", type: "typed" }, { position: at(0, 5), type: "pointed" });
		const moved = after(
			{ query: "h", type: "typed" },
			{ position: at(0, 8), type: "moved" },
			{ position: at(0, 5), type: "pointed" },
		);

		expect(typed).toEqual({ position: at(0, 5), query: "h", status: "text" });
		expect(moved).toEqual({ position: at(0, 5), query: "h", status: "grid" });
	});

	it.each(["moved", "pointed"] as const)("%s to the same index of another section is a new position", (type) => {
		expect(after({ position: at(1, 0), type }).position).toEqual(at(1, 0));
	});

	it.each(["moved", "pointed"] as const)("is the same state when it %s to where it is", (type) => {
		const state = after({ position: at(1, 3), type: "moved" });

		expect(pickerReducer(state, { position: at(1, 3), type })).toBe(state);
	});
});

describe("move", () => {
	// Rows of 8: 1 cell, then 2 rows and 3 cells, then 4 cells
	const sections = [1, 19, 4].map((length) => ({ cells: { length } }));

	it.each([
		["ArrowRight", at(0, 0), at(1, 0)],
		["ArrowLeft", at(1, 0), at(0, 0)],
		["ArrowDown", at(1, 2), at(1, 10)],
		["ArrowUp", at(1, 10), at(1, 2)],
		// A shorter row takes its last cell
		["ArrowDown", at(1, 13), at(1, 18)],
		["ArrowDown", at(1, 18), at(2, 2)],
		["ArrowUp", at(2, 3), at(1, 18)],
		["ArrowUp", at(1, 5), at(0, 0)],
	])("%s from %j leads to %j", (key, from, to) => {
		expect(move(sections, from, key)).toEqual(to);
	});

	it.each([
		["ArrowUp", at(0, 0)],
		["ArrowLeft", at(0, 0)],
		["ArrowDown", at(2, 1)],
		["ArrowRight", at(2, 3)],
	])("%s from %j, at an end of the grid, is the same position", (key, from) => {
		expect(move(sections, from, key)).toBe(from);
	});
});
