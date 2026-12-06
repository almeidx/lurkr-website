import {
	$addUpdateTag,
	$createLineBreakNode,
	$createParagraphNode,
	$createRangeSelection,
	$createTextNode,
	$getRoot,
	$getSelection,
	$hasUpdateTag,
	$isElementNode,
	$isLineBreakNode,
	$isRangeSelection,
	$isTextNode,
	$setSelection,
	COMPOSITION_END_TAG,
	CUT_TAG,
	type ElementNode,
	HISTORY_MERGE_TAG,
	HISTORY_PUSH_TAG,
	type LexicalEditor,
	type LexicalNode,
	mergeRegister,
	type NodeKey,
	PASTE_TAG,
	type PointType,
	type RangeSelection,
	RootNode,
} from "lexical";
import type { MessageFormat } from "@/utils/message-format.ts";
import type { MessagePiece } from "@/utils/message-markdown.ts";
import { type MessageToken, normalizeNewlines, parseMessage, tokenCode } from "@/utils/message-tokens.ts";
import { markdownCss, styledPieces } from "./markdown-css.ts";
import { MessageTokenNode } from "./MessageTokenNode.tsx";

export const EXTERNAL_VALUE_TAG = "external-value";

// The delay of Lexical's history: characters typed within it are one undo step
const MERGE_DELAY = 1000;

export interface ProjectionOptions {
	readonly format: MessageFormat;
	readonly placeholderNames: ReadonlySet<string>;
}

// What the editor holds is always what `styledPieces` makes of its text: a token for each code, a line break for
// each `\n`, and a text node for each run of text in one style. A position in it is an offset in that text.

export function $setMessage(message: string, { format, placeholderNames }: ProjectionOptions) {
	const paragraph = $createParagraphNode();
	paragraph.append(
		...styledPieces(parseMessage(normalizeNewlines(message), placeholderNames, format), format.markdown).map(
			$createPiece,
		),
	);
	$getRoot().clear().append(paragraph);
	return paragraph;
}

// A token or a standard emoji, and the space that follows either when Discord inserts it
export function $insertContent(selection: RangeSelection, content: MessageToken | string) {
	if (typeof content === "string") {
		selection.insertText(`${content} `);
	} else {
		selection.insertNodes([new MessageTokenNode(content), $createTextNode(" ")]);
	}
}

export function $messageText() {
	return $getRoot()
		.getChildren()
		.map((child) => child.getTextContent())
		.join("\n");
}

export function $offsetOf(point: PointType): number {
	const node = point.getNode();
	let offset = 0;

	if ($isElementNode(node)) {
		for (const child of node.getChildren().slice(0, point.offset)) offset += child.getTextContentSize();
		return offset;
	}

	for (let sibling = node.getPreviousSibling(); sibling; sibling = sibling.getPreviousSibling()) {
		offset += sibling.getTextContentSize();
	}

	return offset + point.offset;
}

export function $selectOffsets(anchor: number, focus = anchor): RangeSelection | null {
	const paragraph = $getRoot().getFirstChild();
	if (!$isElementNode(paragraph)) return null;

	const selection = $createRangeSelection();
	$setPoint(selection.anchor, paragraph, anchor);
	$setPoint(selection.focus, paragraph, focus);
	$syncStyle(selection);
	$setSelection(selection);
	return selection;
}

// Keeps the editor as described above after each change, calls `onText` with its text when that changed, and keeps the
// undo steps what they were before the text had styles
export function registerProjection(editor: LexicalEditor, options: ProjectionOptions, onText: (text: string) => void) {
	let committed = editor.getEditorState().read(() => ({ caret: $caret(), text: $messageText() }));
	// Of the last update, as Lexical's history has them: it merges an update into the undo step before it when both
	// insert, or both delete, one character, within the delay
	let last = { kind: "other" as ChangeKind, restyled: false, time: 0 };
	let pending: { kind: ChangeKind; restyled: boolean } | null = null;

	return mergeRegister(
		editor.registerNodeTransform(RootNode, (root) => {
			const paragraph = root.getFirstChild();
			// Replacing the text an input method is composing would end the composition: it is styled once that is over
			if (!$isElementNode(paragraph) || editor.isComposing()) return;

			const text = $messageText();
			const changed = $project(paragraph, text, options);
			if ($hasUpdateTag(COMPOSITION_END_TAG)) return;

			if (text === committed.text) {
				$addUpdateTag(HISTORY_MERGE_TAG);
				return;
			}

			const kind =
				changed === "tokens" || $hasUpdateTag(PASTE_TAG) || $hasUpdateTag(CUT_TAG) || $hasUpdateTag(HISTORY_PUSH_TAG)
					? "other"
					: changeKind(committed.text, committed.caret, text, $caret());
			const restyled = changed === "styles" || (pending?.restyled ?? false);
			pending = { kind, restyled };

			// Lexical tells what an update did from the nodes it changed. One that also restyled changed several, which
			// reads as something else than typing, and so does the update after it: both would start an undo step.
			if (
				(restyled || last.restyled) &&
				kind !== "other" &&
				kind === last.kind &&
				Date.now() < last.time + MERGE_DELAY
			) {
				$addUpdateTag(HISTORY_MERGE_TAG);
			}
		}),
		editor.registerUpdateListener(({ dirtyElements, dirtyLeaves, editorState, tags }) => {
			const isDirty = dirtyElements.size > 0 || dirtyLeaves.size > 0;
			const caret = editorState.read($caret);
			const text = isDirty ? editorState.read($messageText) : committed.text;

			last = {
				kind: pending && text !== committed.text ? pending.kind : "other",
				restyled: pending?.restyled ?? false,
				time: Date.now(),
			};
			pending = null;
			committed = { caret, text };

			if (isDirty && !tags.has(EXTERNAL_VALUE_TAG)) onText(text);
		}),
	);
}

type ChangeKind = "delete-after" | "delete-before" | "insert" | "other";

function changeKind(previous: string, previousCaret: number | null, next: string, caret: number | null): ChangeKind {
	if (previousCaret === null || caret === null) return "other";

	// A line break is a node of its own, which Lexical does not count as typing
	if (
		next.length === previous.length + 1 &&
		caret === previousCaret + 1 &&
		next[previousCaret] !== "\n" &&
		next === previous.slice(0, previousCaret) + next[previousCaret] + previous.slice(previousCaret)
	) {
		return "insert";
	}

	if (next.length !== previous.length - 1) return "other";

	if (
		caret === previousCaret - 1 &&
		previous[caret] !== "\n" &&
		next === previous.slice(0, caret) + previous.slice(previousCaret)
	) {
		return "delete-before";
	}

	return caret === previousCaret &&
		previous[caret] !== "\n" &&
		next === previous.slice(0, caret) + previous.slice(caret + 1)
		? "delete-after"
		: "other";
}

// Replaces the nodes that are not what the text makes them, and says what kind of nodes those were
function $project(paragraph: ElementNode, text: string, { format, placeholderNames }: ProjectionOptions) {
	const children = paragraph.getChildren();
	const pieces = styledPieces(parseMessage(text, placeholderNames, format), format.markdown);
	let start = 0;
	let childrenEnd = children.length;
	let piecesEnd = pieces.length;

	while (start < childrenEnd && start < piecesEnd && $isPiece(children[start], pieces[start])) start++;

	while (childrenEnd > start && piecesEnd > start && $isPiece(children[childrenEnd - 1], pieces[piecesEnd - 1])) {
		childrenEnd--;
		piecesEnd--;
	}

	if (start === childrenEnd && start === piecesEnd) return null;

	const selection = $getSelection();
	const offsets = $isRangeSelection(selection) ? [$offsetOf(selection.anchor), $offsetOf(selection.focus)] : null;
	const replaced = children.slice(start, childrenEnd);
	const replacements = pieces.slice(start, piecesEnd);

	paragraph.splice(start, replaced.length, replacements.map($createPiece));

	// The caret stays where it was in the text, whichever node that is in now
	if ($isRangeSelection(selection) && offsets) {
		$setPoint(selection.anchor, paragraph, offsets[0] ?? 0);
		$setPoint(selection.focus, paragraph, offsets[1] ?? 0);
		$syncStyle(selection);
	}

	return replaced.some((node) => node instanceof MessageTokenNode) ||
		replacements.some((piece) => piece.type === "token")
		? "tokens"
		: "styles";
}

function $isPiece(node: LexicalNode | undefined, piece: MessagePiece | undefined): boolean {
	switch (piece?.type) {
		case "text":
			return (
				$isTextNode(node) &&
				node.isSimpleText() &&
				node.getTextContent() === piece.text &&
				node.getStyle() === markdownCss(piece.styles).text
			);

		case "break":
			return $isLineBreakNode(node);

		case "token":
			return node instanceof MessageTokenNode && tokenCode(node.__token) === tokenCode(piece.token);

		default:
			return false;
	}
}

function $createPiece(piece: MessagePiece): LexicalNode {
	switch (piece.type) {
		case "text":
			return $createTextNode(piece.text).setStyle(markdownCss(piece.styles).text);

		case "break":
			return $createLineBreakNode();

		case "token":
			return new MessageTokenNode(piece.token);
	}
}

function $caret(): number | null {
	const selection = $getSelection();
	return $isRangeSelection(selection) && selection.isCollapsed() ? $offsetOf(selection.anchor) : null;
}

function $setPoint(point: PointType, paragraph: ElementNode, offset: number) {
	point.set(...$locate(paragraph, offset));
}

// The node an offset in the text is in, and where in it
export function $locate(
	paragraph: ElementNode,
	offset: number,
): [key: NodeKey, offset: number, type: "element" | "text"] {
	let start = 0;
	let index = 0;

	for (const child of paragraph.getChildren()) {
		const size = child.getTextContentSize();

		// The end of a text node rather than the start of the next: what is typed there continues it
		if ($isTextNode(child) && offset <= start + size) return [child.getKey(), offset - start, "text"];
		if (offset === start) break;

		start += size;
		index++;
	}

	return [paragraph.getKey(), index, "element"];
}

// Lexical gives what is typed the style of the selection, not of the node the caret is in
function $syncStyle(selection: RangeSelection) {
	const node = selection.anchor.getNode();
	selection.setStyle($isTextNode(node) ? node.getStyle() : "");
}
