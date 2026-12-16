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
import { markdownCss } from "@/modules/dashboard/messages/editor/markdown-css.ts";
import { MessageTokenNode } from "@/modules/dashboard/messages/editor/message-token-node.tsx";
import type { MessageFormat } from "@/modules/dashboard/messages/message-format.ts";
import { type MessagePiece, messagePieces } from "@/modules/dashboard/messages/message-markdown.ts";
import {
	locateOffset,
	type MessageToken,
	normalizeNewlines,
	parseMessage,
	tokenCode,
} from "@/modules/dashboard/messages/message-tokens.ts";
import { Time } from "@/utils/time.ts";

export const MERGE_DELAY = Time.Seconds;

export interface ProjectionOptions {
	readonly format: MessageFormat;
	readonly placeholderNames: ReadonlySet<string>;
}

// The one paragraph of the editor always holds what `styledPieces` makes of its text, and a position in it is an
// offset in that text

// Text that looks the same is one piece: Lexical joins text nodes that have the same style
export function styledPieces(text: string, { format, placeholderNames }: ProjectionOptions): MessagePiece[] {
	const pieces: MessagePiece[] = [];

	for (const piece of messagePieces(parseMessage(text, placeholderNames, format), format.markdown)) {
		const previous = pieces.at(-1);

		if (
			piece.type === "text" &&
			previous?.type === "text" &&
			markdownCss(previous.styles).text === markdownCss(piece.styles).text
		) {
			pieces[pieces.length - 1] = { ...previous, text: previous.text + piece.text };
		} else {
			pieces.push(piece);
		}
	}

	return pieces;
}

export function $setMessage(message: string, options: ProjectionOptions) {
	const paragraph = $createParagraphNode();
	paragraph.append(...styledPieces(normalizeNewlines(message), options).map($createPiece));
	$getRoot().clear().append(paragraph);
	return paragraph;
}

export function $insertContent(selection: RangeSelection, content: MessageToken | string, spaced: boolean) {
	if (typeof content === "string") {
		selection.insertText(spaced ? `${content} ` : content);
	} else {
		const token = new MessageTokenNode(content);
		selection.insertNodes(spaced ? [token, $createTextNode(" ")] : [token]);
	}
}

export function $messageText() {
	return $getRoot().getTextContent();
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

export function registerProjection(editor: LexicalEditor, options: ProjectionOptions, onText: (text: string) => void) {
	let committed = editor.getEditorState().read(() => ({ caret: $caret(), text: $messageText() }));
	let last = { kind: "other" as ChangeKind, restyled: false, time: 0 };
	let pending: { kind: ChangeKind; restyled: boolean } | null = null;
	// The transform runs again on what it changed, which is the same text
	let projected: { pieces: MessagePiece[]; text: string } | null = null;

	return mergeRegister(
		editor.registerNodeTransform(RootNode, (root) => {
			const paragraph = root.getFirstChild();
			// Replacing the text an input method is composing would end the composition: it is styled once that is over
			if (!$isElementNode(paragraph) || editor.isComposing()) return;

			const text = $messageText();

			if (projected?.text !== text) {
				projected = { pieces: styledPieces(text, options), text };
			}

			const changed = $project(paragraph, projected.pieces);
			if ($hasUpdateTag(COMPOSITION_END_TAG)) return;

			if (text === committed.text) {
				$addUpdateTag(HISTORY_MERGE_TAG);
				return;
			}

			// When the transform runs again the tokens are in place, and a code completing looks like one character typed
			const kind =
				pending?.kind === "other" ||
				changed === "tokens" ||
				$hasUpdateTag(PASTE_TAG) ||
				$hasUpdateTag(CUT_TAG) ||
				$hasUpdateTag(HISTORY_PUSH_TAG)
					? "other"
					: changeKind(committed.text, committed.caret, text, $caret());
			const restyled = changed === "styles" || (pending?.restyled ?? false);
			pending = { kind, restyled };

			// Lexical's history merges two updates that each insert, or each delete, one character: it tells by the nodes
			// they changed, so one that also restyled, and the one after it, would each start an undo step
			if (
				(restyled || last.restyled) &&
				kind !== "other" &&
				kind === last.kind &&
				Date.now() < last.time + MERGE_DELAY
			) {
				$addUpdateTag(HISTORY_MERGE_TAG);
			}
		}),
		editor.registerUpdateListener(({ dirtyElements, dirtyLeaves, editorState }) => {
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

			if (isDirty) onText(text);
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

// Line by line, so that a line break is never replaced by another: to a single-line editor that is a pasted one
function $project(paragraph: ElementNode, pieces: readonly MessagePiece[]) {
	const children = paragraph.getChildren();
	const nodeBreaks = children.flatMap((child, index) => ($isLineBreakNode(child) ? [index] : []));
	const pieceBreaks = pieces.flatMap((piece, index) => (piece.type === "break" ? [index] : []));
	// A line break typed inside a text node is in the text and not among the nodes: all is one line then
	const lines = nodeBreaks.length === pieceBreaks.length ? nodeBreaks.length : 0;
	const selection = $getSelection();
	let offsets: [anchor: number, focus: number] | null = null;
	let changed: "styles" | "tokens" | null = null;

	// From the last line, so that the indexes of the lines before it stay right
	for (let line = lines; line >= 0; line--) {
		let start = line > 0 ? (nodeBreaks[line - 1] ?? 0) + 1 : 0;
		let pieceStart = line > 0 ? (pieceBreaks[line - 1] ?? 0) + 1 : 0;
		let end = line < lines ? (nodeBreaks[line] ?? 0) : children.length;
		let pieceEnd = line < lines ? (pieceBreaks[line] ?? 0) : pieces.length;

		while (start < end && pieceStart < pieceEnd && $isPiece(children[start], pieces[pieceStart])) {
			start++;
			pieceStart++;
		}

		while (end > start && pieceEnd > pieceStart && $isPiece(children[end - 1], pieces[pieceEnd - 1])) {
			end--;
			pieceEnd--;
		}

		if (start === end && pieceStart === pieceEnd) continue;

		if ($isRangeSelection(selection)) offsets ??= [$offsetOf(selection.anchor), $offsetOf(selection.focus)];

		const replaced = children.slice(start, end);
		const replacements = pieces.slice(pieceStart, pieceEnd);
		paragraph.splice(start, replaced.length, replacements.map($createPiece));

		if (
			replaced.some((node) => node instanceof MessageTokenNode) ||
			replacements.some((piece) => piece.type === "token")
		) {
			changed = "tokens";
		} else {
			changed ??= "styles";
		}
	}

	if ($isRangeSelection(selection) && offsets) {
		$setPoint(selection.anchor, paragraph, offsets[0]);
		$setPoint(selection.focus, paragraph, offsets[1]);
		$syncStyle(selection);
	}

	return changed;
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

export function $locate(
	paragraph: ElementNode,
	offset: number,
): [key: NodeKey, offset: number, type: "element" | "text"] {
	const children = paragraph.getChildren();
	const location = locateOffset(
		children.map((child) => ({ isText: $isTextNode(child), size: child.getTextContentSize() })),
		offset,
	);
	const node = children[location.index];

	return location.type === "text" && node
		? [node.getKey(), location.offset, "text"]
		: [paragraph.getKey(), location.index, "element"];
}

// Lexical gives what is typed the style of the selection, not of the node the caret is in
function $syncStyle(selection: RangeSelection) {
	const node = selection.anchor.getNode();
	selection.setStyle($isTextNode(node) ? node.getStyle() : "");
}
