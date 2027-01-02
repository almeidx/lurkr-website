import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { createEditor, HISTORIC_TAG, HISTORY_MERGE_TAG, type LexicalEditor } from "lexical";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MessageTokenNode } from "@/modules/dashboard/messages/editor/message-token-node.tsx";
import {
	$messageText,
	$selectOffsets,
	$setMessage,
	MERGE_DELAY,
	registerProjection,
} from "@/modules/dashboard/messages/editor/projection.ts";
import { MESSAGE_FORMATS } from "@/modules/dashboard/messages/message-format.ts";

beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

const options = { format: MESSAGE_FORMATS.content, placeholderNames: new Set<string>() };

function setText(editor: LexicalEditor, text: string) {
	editor.update(() => void $setMessage(text, options).selectEnd(), { discrete: true });
}

function open(text: string) {
	const editor = createEditor({
		nodes: [MessageTokenNode],
		onError: (error) => {
			throw error;
		},
	});
	setText(editor, text);
	return editor;
}

function register(editor: LexicalEditor) {
	registerProjection(editor, options, () => {});
	// The registration itself schedules an update
	editor.update(() => {}, { discrete: true });
}

// Types or deletes the last character, and says whether the update was merged into the undo step before it
function edit(editor: LexicalEditor, to: string) {
	let merged: boolean | undefined;
	const unregister = editor.registerUpdateListener(({ tags }) => {
		merged = tags.has(HISTORY_MERGE_TAG);
	});

	editor.update(
		() => {
			const { length } = $messageText();
			if (to.length > length) $selectOffsets(length)?.insertText(to.slice(length));
			else $selectOffsets(to.length, length)?.removeText();
		},
		{ discrete: true },
	);
	unregister();

	expect(editor.read($messageText)).toBe(to);
	return merged;
}

it.each([
	["keeps it in the step", MERGE_DELAY - 1, true],
	["starts a step after a pause", MERGE_DELAY, false],
])("typing that restyles: %s", (_name, wait, merged) => {
	const editor = open("*a");
	register(editor);

	edit(editor, "*ab");
	vi.advanceTimersByTime(wait);

	expect(edit(editor, "*ab*")).toBe(merged);
});

// Restoring a state one character away looks like typing or deleting that character
it.each([
	["deleting after an undo or redo that took a character away", "*a*b", "*a*", "*a"],
	["typing after an undo or redo that put a character back", "*a", "*ab", "*ab*"],
])("starts an undo step for %s", (_name, from, restored, edited) => {
	const editor = open(restored);
	const state = editor.getEditorState();
	setText(editor, from);
	register(editor);

	editor.setEditorState(state, { tag: HISTORIC_TAG });

	expect(edit(editor, edited)).toBe(false);
});

it("starts an undo step for the edit after any undo or redo of one character", async () => {
	const anyText = fc.string({ maxLength: 6, unit: anyCharacterOf("*_ab ") });

	await fc.assert(
		fc.property(anyText, anyCharacterOf("*_a"), anyCharacterOf("*_a"), fc.boolean(), (text, last, typed, isTyped) => {
			// What undoes typing looks like deleting, and what undoes deleting like typing
			const [from, restored] = isTyped ? [text, text + last] : [text + last, text];
			fc.pre(isTyped || restored.length > 0);
			const editor = open(restored);
			const state = editor.getEditorState();
			setText(editor, from);
			register(editor);

			editor.setEditorState(state, { tag: HISTORIC_TAG });

			expect(edit(editor, isTyped ? restored + typed : restored.slice(0, -1))).toBe(false);
		}),
	);
});
