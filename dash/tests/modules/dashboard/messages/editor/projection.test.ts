import { createEditor, HISTORIC_TAG, HISTORY_MERGE_TAG } from "lexical";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MessageTokenNode } from "@/modules/dashboard/messages/editor/message-token-node.tsx";
import {
	$messageText,
	$selectOffsets,
	$setMessage,
	registerProjection,
} from "@/modules/dashboard/messages/editor/projection.ts";
import { MESSAGE_FORMATS } from "@/modules/dashboard/messages/message-format.ts";

beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

// Restoring a state one character away looks like typing or deleting that character
it.each([
	["deleting after an undo or redo that took a character away", "*a*b", "*a*", "*a"],
	["typing after an undo or redo that put a character back", "*a", "*ab", "*ab*"],
])("starts an undo step for %s", (_name, from, restored, edited) => {
	const editor = createEditor({
		nodes: [MessageTokenNode],
		onError: (error) => {
			throw error;
		},
	});
	const options = { format: MESSAGE_FORMATS.content, placeholderNames: new Set<string>() };
	const set = (text: string) => editor.update(() => void $setMessage(text, options).selectEnd(), { discrete: true });

	set(restored);
	const state = editor.getEditorState();
	set(from);
	registerProjection(editor, options, () => {});
	// The registration itself schedules an update
	editor.update(() => {}, { discrete: true });

	editor.setEditorState(state, { tag: HISTORIC_TAG });

	let merged: boolean | undefined;
	editor.registerUpdateListener(({ tags }) => {
		merged = tags.has(HISTORY_MERGE_TAG);
	});
	editor.update(
		() => {
			if (edited.length > restored.length) $selectOffsets(restored.length)?.insertText(edited.slice(-1));
			else $selectOffsets(edited.length, restored.length)?.removeText();
		},
		{ discrete: true },
	);

	expect(editor.read($messageText)).toBe(edited);
	expect(merged).toBe(false);
});
