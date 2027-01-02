import * as fc from "fast-check";
import { expect, it } from "vitest";
import { initialUndoState, joinsUndoStep, undoReducer } from "@/modules/dashboard/messages/editor/undo-state.ts";

const DELAY = 1000;

interface Update {
	readonly action: "delete-after" | "delete-before" | "insert" | "move";
	readonly caret: number;
	readonly character: string;
	/** Since the update before it. */
	readonly pause: number;
	readonly restyled: boolean;
	/** What undo, redo, a paste or a picker does, however small the change. */
	readonly separate: boolean;
}

const anyUpdate: fc.Arbitrary<Update> = fc.record({
	action: fc.constantFrom("delete-after", "delete-before", "insert", "insert", "move"),
	caret: fc.nat(10),
	character: fc.constantFrom("a", "b", "*", "\n"),
	pause: fc.constantFrom(0, DELAY - 1, DELAY),
	restyled: fc.boolean(),
	separate: fc.oneof({ arbitrary: fc.constant(false), weight: 4 }, { arbitrary: fc.constant(true), weight: 1 }),
});

function apply({ action, caret: to, character }: Update, text: string, caret: number) {
	switch (action) {
		case "insert":
			return { caret: caret + 1, changed: character, text: text.slice(0, caret) + character + text.slice(caret) };
		case "delete-before":
			return {
				caret: Math.max(caret - 1, 0),
				changed: text[caret - 1],
				text: text.slice(0, Math.max(caret - 1, 0)) + text.slice(caret),
			};
		case "delete-after":
			return { caret, changed: text[caret], text: text.slice(0, caret) + text.slice(caret + 1) };
		case "move":
			return { caret: Math.min(to, text.length), changed: undefined, text };
	}
}

it("joins an edit to the undo step before it only when both typed, or both deleted, one character in a row", async () => {
	await fc.assert(
		fc.property(fc.array(anyUpdate), (updates) => {
			let text = "a*b";
			let caret = 3;
			let now = 0;
			let state = initialUndoState({ caret, text });
			let previous: Pick<Update, "action" | "restyled"> | null = null;

			for (const update of updates) {
				const { action, pause, restyled, separate } = update;
				const next = apply(update, text, caret);
				const isEdit = next.text !== text;
				now += pause;

				if (isEdit) {
					state = undoReducer(state, { caret: next.caret, restyled, separate, text: next.text, type: "changed" });
				}

				const isKeystroke = isEdit && !separate && next.changed !== "\n";
				expect(joinsUndoStep(state, next.text, now)).toBe(
					!isEdit || (isKeystroke && previous?.action === action && (restyled || previous.restyled) && pause < DELAY),
				);

				state = undoReducer(state, { caret: next.caret, text: next.text, type: "committed", until: now + DELAY });
				previous = isKeystroke ? { action, restyled } : null;
				({ caret, text } = next);
			}
		}),
	);
});
