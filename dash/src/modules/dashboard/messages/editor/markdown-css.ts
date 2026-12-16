import type { CSSProperties } from "react";
import type { MessageFormat } from "@/modules/dashboard/messages/message-format.ts";
import {
	CODE,
	MarkdownStyle,
	type MessagePiece,
	messagePieces,
} from "@/modules/dashboard/messages/message-markdown.ts";
import { parseMessage } from "@/modules/dashboard/messages/message-tokens.ts";

const HEADING = MarkdownStyle.heading1 | MarkdownStyle.heading2 | MarkdownStyle.heading3;

const cache = new Map<number, MarkdownCss>();

// `text` is what Lexical sets on a text node, `style` the same declarations for React in the server's HTML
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

	if (styles & MarkdownStyle.spoiler) {
		declarations.push(["background-color", "color-mix(in oklab, var(--foreground) 22%, transparent)"]);
	}

	if (styles & MarkdownStyle.marker) declarations.push(["color", "var(--muted)"]);

	// The bar of a quote is the border of its `> `: a box as tall as the line, so that the bars of consecutive lines
	// join, and `pre` so that the space after `>` is not dropped as the last one of a line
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

export interface ProjectionOptions {
	readonly format: MessageFormat;
	readonly placeholderNames: ReadonlySet<string>;
}

interface MarkdownCss {
	readonly style: CSSProperties;
	readonly text: string;
}
