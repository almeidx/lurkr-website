import {
	$getSelection,
	$isRangeSelection,
	COMMAND_PRIORITY_LOW,
	FORMAT_TEXT_COMMAND,
	type LexicalEditor,
} from "lexical";
import { $messageText, $offsetOf, $selectOffsets } from "./projection.ts";

// Ctrl/Cmd+B, I and U, which Lexical reads as this command: as in Discord, they put the markers around the selection,
// or take them away when they are there
export function registerMarkdownShortcuts(editor: LexicalEditor) {
	return editor.registerCommand(
		FORMAT_TEXT_COMMAND,
		(format) => {
			if (format !== "bold" && format !== "italic" && format !== "underline") return false;

			const selection = $getSelection();
			if (!$isRangeSelection(selection)) return false;

			const text = $messageText();
			const anchor = $offsetOf(selection.anchor);
			const focus = $offsetOf(selection.focus);
			const start = Math.min(anchor, focus);
			const end = Math.max(anchor, focus);
			const marker = format === "bold" ? "**" : format === "underline" ? "__" : "*";
			// `*` is also half of `**`, and `_` half of `__`: an odd run of them is italic, two or more bold or underline
			const closes = (count: number) => (format === "italic" ? count % 2 === 1 : count >= 2);
			const around = (character: string) => Math.min(run(text, start - 1, -1, character), run(text, end, 1, character));
			const inside = (character: string) =>
				end - start > 2 * marker.length
					? Math.min(run(text, start, 1, character), run(text, end - 1, -1, character))
					: 0;
			const character = format === "italic" && !closes(around("*")) && !closes(inside("*")) ? "_" : (marker[0] ?? "");

			if (closes(around(character))) {
				$selectOffsets(end, end + marker.length)?.removeText();
				$selectOffsets(start - marker.length, start)?.removeText();
				$selectOffsets(start - marker.length, end - marker.length);
			} else if (closes(inside(character))) {
				$selectOffsets(end - marker.length, end)?.removeText();
				$selectOffsets(start, start + marker.length)?.removeText();
				$selectOffsets(start, end - 2 * marker.length);
			} else {
				$selectOffsets(end)?.insertText(marker);
				$selectOffsets(start)?.insertText(marker);
				$selectOffsets(start + marker.length, end + marker.length);
			}

			return true;
		},
		COMMAND_PRIORITY_LOW,
	);
}

// How many times `character` repeats from `index` on, in the direction of `step`
function run(text: string, index: number, step: number, character: string) {
	let count = 0;
	while (text[index + count * step] === character) count++;
	return count;
}
