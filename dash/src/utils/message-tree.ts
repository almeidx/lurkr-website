import {
	CODE,
	type MarkdownMode,
	type MarkdownSpan,
	markdownSpans,
	MarkdownStyle,
	maskTokens,
} from "@/utils/message-markdown.ts";
import { type MessageSegment, type MessageToken, tokenCode } from "@/utils/message-tokens.ts";

export type MessageNode =
	| { readonly children: MessageNode[]; readonly href?: string; readonly style: number; readonly type: "span" }
	| { readonly text: string; readonly type: "text" }
	| { readonly token: MessageToken; readonly type: "token" };

const MAX_JUMBO_EMOJIS = 30;
// Past this depth a span keeps its text and loses its style: rendering a wall of markers must not run out of stack
const MAX_DEPTH = 16;

// Discord puts what follows these on a new line, and takes the line break after them as that
const BLOCK =
	MarkdownStyle.codeBlock |
	MarkdownStyle.heading1 |
	MarkdownStyle.heading2 |
	MarkdownStyle.heading3 |
	MarkdownStyle.subtext;

const OUTER_LINE_BREAKS = /^\n+|\n+$/g;

// What Discord renders of a message: the styled spans as a tree, without their markers
export function messageTree(segments: readonly MessageSegment[], mode: MarkdownMode = "full"): MessageNode[] {
	const masked = maskTokens(segments);
	const spans = markdownSpans(masked, mode);
	const root: MessageNode[] = [];
	const open: { readonly children: MessageNode[]; readonly span: MarkdownSpan }[] = [];
	let children = root;
	let position = 0;
	let nextSpan = 0;
	let segmentIndex = 0;
	let segmentStart = 0;

	function append(end: number) {
		// Discord shows a mention or an emoji inside code as it is written
		const isCode = Boolean((open.at(-1)?.span.style ?? 0) & CODE);

		while (position < end) {
			const segment = segments[segmentIndex];
			if (!segment) return;

			const code = segment.type === "text" ? segment.text : tokenCode(segment);
			const segmentEnd = segmentStart + code.length;

			if (segment.type === "text" || isCode) {
				const text = code.slice(position - segmentStart, end - segmentStart);
				const last = children.at(-1);

				if (last?.type === "text") children[children.length - 1] = { text: last.text + text, type: "text" };
				else if (text) children.push({ text, type: "text" });
			} else if (position === segmentStart) {
				children.push({ token: segment, type: "token" });
			}

			position = Math.min(end, segmentEnd);

			if (position === segmentEnd) {
				segmentIndex++;
				segmentStart = segmentEnd;
			}
		}
	}

	// Past markers: what is among them is not shown
	function skip(end: number) {
		position = end;

		for (let segment = segments[segmentIndex]; segment; segment = segments[segmentIndex]) {
			const segmentEnd = segmentStart + (segment.type === "text" ? segment.text : tokenCode(segment)).length;
			if (segmentEnd > position) return;

			segmentIndex++;
			segmentStart = segmentEnd;
		}
	}

	// A list and not recursion: text can be nested deeper than calls can be
	for (;;) {
		const top = open.at(-1);
		const contentEnd = top ? top.span.end - top.span.close : masked.length;
		const span = spans[nextSpan];

		if (span && span.start < contentEnd) {
			append(span.start);
			skip(span.start + span.open);
			open.push({ children: (children = []), span });
			nextSpan++;
			continue;
		}

		append(contentEnd);
		if (!top) return root;

		open.pop();
		skip(top.span.end);
		children = open.at(-1)?.children ?? root;

		if (top.span.style === 0) continue;

		if (open.length >= MAX_DEPTH) {
			children.push(...top.children);
			continue;
		}

		const [code] = top.children;

		children.push({
			children:
				top.span.style === MarkdownStyle.codeBlock && code?.type === "text"
					? [{ text: code.text.replaceAll(OUTER_LINE_BREAKS, ""), type: "text" }]
					: top.children,
			href: top.span.href,
			style: top.span.style,
			type: "span",
		});

		if (top.span.style & BLOCK && masked[position] === "\n") skip(position + 1);
	}
}

// Emojis are large in a message that is nothing else, up to 30 of them
export function isJumbo(nodes: readonly MessageNode[]): boolean {
	let emojis = 0;

	for (const node of nodes) {
		if (node.type === "token" && (node.token.type === "emoji" || node.token.type === "unicodeEmoji")) emojis++;
		else if (node.type !== "text" || node.text.trim()) return false;
	}

	return emojis > 0 && emojis <= MAX_JUMBO_EMOJIS;
}
