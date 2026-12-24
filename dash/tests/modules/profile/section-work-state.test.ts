import { describe, expect, it } from "vitest";
import {
	initialSectionWorkState,
	mayFillField,
	type SectionWorkEvent,
	sectionWorkReducer,
	type SectionWorkState,
} from "@/modules/profile/section-work-state.ts";

type Write = "resetting" | "saving";

const read = Symbol("read");
const save = Symbol("save");
const reset = Symbol("reset");

const readStarted = { task: read, type: "readStarted" } as const;
const saveStarted = { task: save, type: "writeStarted", write: "saving" } as const;
const resetStarted = { task: reset, type: "writeStarted", write: "resetting" } as const;

function after(...events: SectionWorkEvent<Write>[]) {
	return events.reduce<SectionWorkState<Write>>(sectionWorkReducer, initialSectionWorkState);
}

describe("section work", () => {
	it("doesn't start a second write, or a read, while a write runs", () => {
		const saving = after(saveStarted);

		expect(sectionWorkReducer(saving, resetStarted)).toBe(saving);
		expect(sectionWorkReducer(saving, readStarted)).toBe(saving);
	});

	it("doesn't start a second read while one runs", () => {
		const reading = after(readStarted);

		expect(sectionWorkReducer(reading, { task: Symbol("read"), type: "readStarted" })).toBe(reading);
	});

	it("keeps an edit made while a write runs, and forgets it for the next write", () => {
		expect(mayFillField(after(saveStarted), save)).toBe(true);
		expect(mayFillField(after(saveStarted, { type: "edited" }), save)).toBe(false);

		const next = after(saveStarted, { type: "edited" }, { task: save, type: "succeeded" }, resetStarted);
		expect(mayFillField(next, reset)).toBe(true);
	});

	it("shows a failure until the field is edited or the next write starts", () => {
		const failed = after(saveStarted, { message: "No", task: save, type: "failed" });
		expect(failed).toEqual({ message: "No", status: "failed" });

		expect(sectionWorkReducer(failed, { type: "edited" })).toEqual({ status: "idle" });
		expect(sectionWorkReducer(failed, saveStarted).status).toBe("writing");
	});

	it.each([
		["a save", [saveStarted], "writing"],
		["a reset", [resetStarted], "writing"],
		["an edit", [{ type: "edited" }], "idle"],
		["an edit and another read", [{ type: "edited" }, { task: Symbol("read"), type: "readStarted" }], "reading"],
	] as const)("lets %s replace a read, whose late answer then changes nothing", (_, events, status) => {
		const replaced = after(readStarted, ...events);
		expect(replaced.status).toBe(status);

		expect(mayFillField(replaced, read)).toBe(false);
		expect(sectionWorkReducer(replaced, { task: read, type: "succeeded" })).toBe(replaced);
		expect(sectionWorkReducer(replaced, { message: "No", task: read, type: "failed" })).toBe(replaced);
	});
});
