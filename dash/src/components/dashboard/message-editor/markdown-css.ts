import type { CSSProperties } from "react";
import { type MarkdownMode, MarkdownStyle, type MessagePiece, messagePieces } from "@/utils/message-markdown.ts";
import type { MessageSegment } from "@/utils/message-tokens.ts";

const HEADING = MarkdownStyle.heading1 | MarkdownStyle.heading2 | MarkdownStyle.heading3;
const CODE = MarkdownStyle.code | MarkdownStyle.codeBlock;

const cache = new Map<number, MarkdownCss>();

// The same declarations twice: as the text Lexical sets on the element of a text node, and as the object React
// takes for the same text in the server's HTML
export function markdownCss(styles: number): MarkdownCss {
	let css = cache.get(styles);

	if (!css) {
		const declarations = declare(styles);

		css = {
			style: Object.fromEntries(
				declarations.map(([property, value]) => [
					property.replaceAll(/-[a-z]/g, (letter) => letter.slice(1).toUpperCase()),
					value,
				]),
			),
			text: declarations.map(([property, value]) => `${property}: ${value};`).join(" "),
		};
		cache.set(styles, css);
	}

	return css;
}

// The pieces of a message as the editor shows them: text that looks the same is one piece, whatever its styles are
// called. Lexical joins text nodes that have the same style, so two pieces for them would not last.
export function styledPieces(segments: readonly MessageSegment[], mode: MarkdownMode): MessagePiece[] {
	const pieces: MessagePiece[] = [];

	for (const piece of messagePieces(segments, mode)) {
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

function declare(styles: number): [property: string, value: string][] {
	const declarations: [string, string][] = [];
	const lines: string[] = [];

	if (styles & (MarkdownStyle.bold | HEADING)) declarations.push(["font-weight", "700"]);
	if (styles & MarkdownStyle.italic) declarations.push(["font-style", "italic"]);
	// Not on the markers: a line through `~~` or under `__` hides them
	if (styles & MarkdownStyle.underline && !(styles & MarkdownStyle.marker)) lines.push("underline");
	if (styles & MarkdownStyle.strikethrough && !(styles & MarkdownStyle.marker)) lines.push("line-through");
	if (lines.length) declarations.push(["text-decoration-line", lines.join(" ")]);

	if (styles & MarkdownStyle.heading1) declarations.push(["font-size", "1.5em"]);
	if (styles & MarkdownStyle.heading2) declarations.push(["font-size", "1.25em"]);
	if (styles & MarkdownStyle.subtext) declarations.push(["font-size", "0.8125em"], ["color", "var(--muted)"]);

	if (styles & CODE) {
		declarations.push(
			["font-family", "var(--font-mono)"],
			["font-size", "0.875em"],
			["background-color", "color-mix(in oklab, var(--foreground) 10%, transparent)"],
		);
	}

	// Readable while it is edited: Discord only hides a spoiler once the message is sent
	if (styles & MarkdownStyle.spoiler) {
		declarations.push(["background-color", "color-mix(in oklab, var(--foreground) 22%, transparent)"]);
	}

	if (styles & MarkdownStyle.marker) declarations.push(["color", "var(--muted)"]);

	// The bar of a quote, drawn by the `> ` that starts its line. A box as tall as the line, so that the bars of
	// consecutive lines join, and `pre` so that the space after `>` is not dropped as the last one of a line.
	if (styles & MarkdownStyle.quotePrefix) {
		declarations.push(
			["display", "inline-block"],
			["white-space", "pre"],
			["border-inline-start", "0.25em solid color-mix(in oklab, var(--foreground) 25%, transparent)"],
			["padding-inline-start", "0.5em"],
		);
	}

	return declarations;
}

interface MarkdownCss {
	readonly style: CSSProperties;
	readonly text: string;
}
