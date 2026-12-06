import { isHttpUrl } from "@/utils/is-http-url.ts";
import { type MessageSegment, type MessageToken, tokenCode } from "@/utils/message-tokens.ts";

export const MarkdownStyle = {
	bold: 1,
	code: 16,
	codeBlock: 32,
	heading1: 128,
	heading2: 256,
	heading3: 512,
	italic: 2,
	link: 2048,
	marker: 4096,
	quote: 16_384,
	quotePrefix: 8192,
	spoiler: 64,
	strikethrough: 8,
	subtext: 1024,
	underline: 4,
} as const;

export const CODE = MarkdownStyle.code | MarkdownStyle.codeBlock;

export type MarkdownMode = "full" | "inline" | "no-headings" | "off";

export type MessagePiece =
	| { readonly styles: number; readonly text: string; readonly type: "text" }
	| { readonly token: MessageToken; readonly type: "token" }
	| { readonly type: "break" };

// A stretch of the text and the markers at its ends, which Discord does not show. Without a style it is all marker.
export interface MarkdownSpan {
	readonly close: number;
	readonly end: number;
	readonly href?: string;
	readonly open: number;
	readonly start: number;
	readonly style: number;
}

interface ParseContext {
	readonly blocks: boolean;
	readonly headings: boolean;
	readonly nested: NestedText[];
	// Links and escapes are found for the spans alone: the editor shows both as they are written
	readonly spans?: MarkdownSpan[];
	readonly styles?: Uint16Array;
	readonly text: string;
}

interface NestedText {
	readonly base: number;
	readonly inQuote: boolean;
	readonly source: string;
	readonly startsLine?: boolean;
}

// Discord's rules (a fork of simple-markdown) as sticky patterns, each tried on the text it is nested in. The ones
// that backtrack over a long run of one character are not patterns here: see `matchLine` and `matchInlineCode`.
const QUOTE = /( *>>> )[\s\S]*| *> [^\n]*(?:\n *> [^\n]*)*\n?/y;
const QUOTE_PREFIX = / *> /y;
const HEADING_OPENING = / *(#{1,3})[\t ]+/y;
const SUBTEXT_OPENING = / *-#[\t ]+/y;
// Discord's has `\n*` before the closing fence, which matches the same and backtracks
const CODE_BLOCK = /(```(?:[\w#+.-]+?\n)?)\n*[^\n][\s\S]*?```/y;
const ESCAPABLE = /[^\dA-Za-z\s]/;
const BOLD = /\*\*(?:\\[\s\S]|[^\\])+?\*\*(?!\*)/y;
const UNDERLINE = /__(?:\\[\s\S]|[^\\])+?__(?!_)/y;
const ITALIC_STAR = /\*(?=\S)(?:\*\*|\\[\s\S]|\s+(?:\\[\s\S]|[^\s*\\]|\*\*)|[^\s*\\])+?\*(?!\*)/y;
// Discord's also has `\b` before it, which is checked where the rule is tried: a pattern cannot look behind its text
const ITALIC_UNDERSCORE = /_(?:__|\\[\s\S]|[^\\_])+?_\b/y;
const WORD_CHARACTER = /\w/;
const WHITE_SPACE = /[\t ]/;
const ONLY_MARKERS = /^(?:\*+|_+)$/;
const STRIKETHROUGH = /~~[\s\S]+?~~(?!_)/y;
const SPOILER = /\|\|[\s\S]+?\|\|/y;
const LINK_TARGET_OPENING = /\s*<?/y;
const LINK_TARGET_CLOSING = />?(?:\s+['"][\s\S]*?['"])?\s*\)/y;
const ANY_WHITE_SPACE = /\s/;
const NOT_LINE_BREAK = /./;
// A token ends these two: Discord would take a standard emoji as part of the link
const AUTOLINK = /<([^ :>\uFFFC]+:\/[^ >\uFFFC]+)>/y;
const BARE_URL = /https?:\/\/[^\s<\uFFFC]+[^\s"',.:;<\]\uFFFC]/y;
const URL_START = /https?:\/\//;
const ESCAPE = /\\([^\dA-Za-z\s])/g;

const MAY_HAVE_MARKDOWN = /[*_`|~]|^ *(?:#{1,3}[\t ]|-#[\t ]|>)/m;

// Stands for a token where the rules look at characters: not a word character, not white space, not a marker
const TOKEN_FILLER = "\uFFFC";

const HEADINGS = [MarkdownStyle.heading1, MarkdownStyle.heading2, MarkdownStyle.heading3];

export function markdownStyles(text: string, mode: MarkdownMode = "full"): Uint16Array {
	const styles = new Uint16Array(text.length);
	if (mode !== "off" && MAY_HAVE_MARKDOWN.test(text)) parseAll(text, mode, { styles });

	return styles;
}

// The spans of the text, each before the ones inside it
export function markdownSpans(text: string, mode: MarkdownMode = "full"): MarkdownSpan[] {
	const spans: MarkdownSpan[] = [];
	if (mode !== "off") parseAll(text, mode, { spans });

	return spans.sort((a, b) => a.start - b.start || b.end - a.end);
}

export function maskTokens(segments: readonly MessageSegment[]): string {
	let masked = "";

	for (const segment of segments) {
		masked += segment.type === "text" ? segment.text : TOKEN_FILLER.repeat(tokenCode(segment).length);
	}

	return masked;
}

export function messagePieces(segments: readonly MessageSegment[], mode: MarkdownMode = "full"): MessagePiece[] {
	const styles = markdownStyles(maskTokens(segments), mode);
	const pieces: MessagePiece[] = [];
	let offset = 0;

	for (const segment of segments) {
		if (segment.type !== "text") {
			const code = tokenCode(segment);
			const style = styles[offset] ?? 0;

			// Discord shows a mention or an emoji inside code as it is written: the bot replaces a placeholder anywhere
			pieces.push(
				segment.type !== "placeholder" && style & CODE
					? { styles: style, text: code, type: "text" }
					: { token: segment, type: "token" },
			);
			offset += code.length;
			continue;
		}

		const { text } = segment;
		let start = 0;

		for (let index = 0; index <= text.length; index++) {
			const isBreak = text[index] === "\n";
			if (index < text.length && !isBreak && styles[offset + index] === styles[offset + start]) continue;

			if (index > start) {
				pieces.push({ styles: styles[offset + start] ?? 0, text: text.slice(start, index), type: "text" });
			}

			if (isBreak) pieces.push({ type: "break" });
			start = isBreak ? index + 1 : index;
		}

		offset += text.length;
	}

	return pieces;
}

function parseAll(text: string, mode: MarkdownMode, output: Pick<ParseContext, "spans" | "styles">) {
	const context: ParseContext = {
		...output,
		blocks: mode !== "inline",
		headings: mode === "full",
		nested: [{ base: 0, inQuote: false, source: text }],
		text,
	};

	// A list and not recursion: text can be nested deeper than calls can be
	for (let nested = context.nested.pop(); nested; nested = context.nested.pop()) parse(nested, context);
}

function parse(nested: NestedText, context: ParseContext) {
	const { base, inQuote, source, startsLine = false } = nested;
	let position = 0;

	while (position < source.length) {
		const isLineStart =
			position === 0 ? startsLine || base === 0 || context.text[base - 1] === "\n" : source[position - 1] === "\n";

		if (context.blocks && isLineStart) {
			if (inQuote) {
				const prefix = match(QUOTE_PREFIX, source, position);

				if (prefix) {
					const { length } = prefix[0];
					fill(context, base + position, length, MarkdownStyle.marker | MarkdownStyle.quotePrefix);
					context.spans?.push({
						close: 0,
						end: base + position + length,
						open: length,
						start: base + position,
						style: 0,
					});
					position += length;
				}
			} else {
				const quote = match(QUOTE, source, position);

				if (quote) {
					const prefixLength = quote[1]?.length ?? 0;
					fill(context, base + position, prefixLength, MarkdownStyle.marker | MarkdownStyle.quotePrefix);
					context.spans?.push({
						close: 0,
						end: base + position + quote[0].length,
						open: prefixLength,
						start: base + position,
						style: MarkdownStyle.quote,
					});
					context.nested.push({
						base: base + position + prefixLength,
						inQuote: true,
						source: quote[0].slice(prefixLength),
						startsLine: true,
					});
					position += quote[0].length;
					continue;
				}
			}

			const heading = context.headings ? matchLine(HEADING_OPENING, source, position, "#") : null;
			const line = heading ?? matchLine(SUBTEXT_OPENING, source, position, "-#");

			if (line) {
				fillSpan(
					context,
					base + position,
					line.length,
					line.prefixLength,
					line.trailingLength,
					heading ? (HEADINGS[line.level - 1] ?? 0) : MarkdownStyle.subtext,
				);
				context.nested.push({
					base: base + position + line.prefixLength,
					inQuote,
					source: source.slice(position + line.prefixLength, position + line.length - line.trailingLength),
				});
				position += line.length;
				continue;
			}
		}

		position += parseInline(nested, position, context);
	}
}

function parseInline(nested: NestedText, position: number, context: ParseContext) {
	const { base, source } = nested;

	switch (source[position]) {
		case "\\":
			if (!ESCAPABLE.test(source[position + 1] ?? "")) return 1;

			context.spans?.push({ close: 0, end: base + position + 1, open: 1, start: base + position, style: 0 });
			return 2;

		case "[":
		case "<":
		case "h":
			return context.spans && context.blocks ? link(nested, position, context.spans, context.nested) : 1;

		case "`": {
			const block = context.blocks ? match(CODE_BLOCK, source, position) : null;

			if (block) {
				fillSpan(context, base + position, block[0].length, block[1]?.length ?? 3, 3, MarkdownStyle.codeBlock);
				return block[0].length;
			}

			const code = matchInlineCode(source, position);
			// Backticks that nothing closes: none of them can open a code block either
			if (code.ticks === 0) return code.length;

			fillSpan(context, base + position, code.length, code.ticks, code.ticks, MarkdownStyle.code);
			return code.length;
		}

		case "*":
			return emphasis(
				nested,
				position,
				context,
				match(ITALIC_STAR, source, position)?.[0],
				match(BOLD, source, position)?.[0],
				MarkdownStyle.bold,
			);

		case "_":
			return emphasis(
				nested,
				position,
				context,
				WORD_CHARACTER.test(context.text[base + position - 1] ?? "")
					? undefined
					: match(ITALIC_UNDERSCORE, source, position)?.[0],
				match(UNDERLINE, source, position)?.[0],
				MarkdownStyle.underline,
			);

		case "~":
			return wrap(
				nested,
				position,
				context,
				match(STRIKETHROUGH, source, position)?.[0],
				2,
				MarkdownStyle.strikethrough,
			);

		case "|":
			return wrap(nested, position, context, match(SPOILER, source, position)?.[0], 2, MarkdownStyle.spoiler);

		default:
			return 1;
	}
}

// The longer one wins, and italic when they are as long: `***both***` is italic around bold. Only markers, as in the
// empty pair a shortcut inserts, are no italic.
function emphasis(
	nested: NestedText,
	position: number,
	context: ParseContext,
	italic: string | undefined,
	double: string | undefined,
	doubleStyle: number,
) {
	return italic && !ONLY_MARKERS.test(italic) && italic.length >= (double?.length ?? 0)
		? wrap(nested, position, context, italic, 1, MarkdownStyle.italic)
		: wrap(nested, position, context, double, 2, doubleStyle);
}

function wrap(
	{ base, inQuote }: NestedText,
	position: number,
	context: ParseContext,
	whole: string | undefined,
	markerLength: number,
	style: number,
) {
	if (whole === undefined) return 1;

	fillSpan(context, base + position, whole.length, markerLength, markerLength, style);
	context.nested.push({
		base: base + position + markerLength,
		inQuote,
		source: whole.slice(markerLength, whole.length - markerLength),
	});
	return whole.length;
}

// Discord shows a masked link only to a web address, and only with a text that is not an address itself
function link({ base, inQuote, source }: NestedText, position: number, spans: MarkdownSpan[], nested: NestedText[]) {
	const start = base + position;

	if (source[position] === "[") {
		const masked = matchMaskedLink(source, position);
		if (!masked) return 1;

		const text = source.slice(position + 1, masked.textEnd);
		const href = masked.target.replaceAll(ESCAPE, "$1");

		// What looks like a masked link and is none is text as a whole, markdown inside it included
		if (text.trim() && !URL_START.test(text) && !href.includes(TOKEN_FILLER) && isHttpUrl(href)) {
			spans.push({
				close: masked.length - text.length - 1,
				end: start + masked.length,
				href,
				open: 1,
				start,
				style: MarkdownStyle.link,
			});
			nested.push({ base: start + 1, inQuote, source: text });
		}

		return masked.length;
	}

	if (source[position] === "<") {
		const href = match(AUTOLINK, source, position)?.[1];
		if (!href || !isHttpUrl(href)) return 1;

		spans.push({ close: 1, end: start + href.length + 2, href, open: 1, start, style: MarkdownStyle.link });
		return href.length + 2;
	}

	const url = match(BARE_URL, source, position)?.[0];
	if (!url) return 1;

	// A closing bracket at the end belongs to the link only when the link has the bracket that opens it
	const unopened = (/\)*$/.exec(url)?.[0].length ?? 0) - (url.split("(").length - 1);
	const href = unopened > 0 ? url.slice(0, -unopened) : url;

	spans.push({ close: 0, end: start + href.length, href, open: 0, start, style: MarkdownStyle.link });
	return href.length;
}

// `\[((?:\[[^\]]*\]|[^[\]]|\](?=[^[]*\]))*)\]\(\s*<?((?:\([^)]*\)|[^\s\\]|\\.)*?)>?(?:\s+['"][\s\S]*?['"])?\s*\)`, without the
// backtracking: the text ends at the last `](` that an address follows
function matchMaskedLink(source: string, position: number) {
	const lastClosing = source.lastIndexOf(")");
	const textEnds: number[] = [];
	let opening = source.indexOf("[", position + 1);

	for (let index = position + 1; index < source.length; index++) {
		if (index === opening) {
			index = source.indexOf("]", index);
			if (index === -1) break;

			opening = source.indexOf("[", index + 1);
		} else if (source[index] === "]") {
			if (source[index + 1] === "(" && index < lastClosing) textEnds.push(index);

			// A `]` is part of the text only when another follows it before the next `[`
			const closing = source.indexOf("]", index + 1);
			if (closing === -1 || (opening !== -1 && opening < closing)) break;
		}
	}

	for (let textEnd = textEnds.pop(); textEnd !== undefined; textEnd = textEnds.pop()) {
		const start = textEnd + 2 + (match(LINK_TARGET_OPENING, source, textEnd + 2)?.[0].length ?? 0);
		// Where pairs of brackets in the address open: when it fails, the last is a character instead, up to its pair's end
		const pairs: number[] = [];
		let limit = source.length;

		for (let end = start; ;) {
			while (end < limit) {
				const closing = match(LINK_TARGET_CLOSING, source, end);
				if (closing) return { length: end + closing[0].length - position, target: source.slice(start, end), textEnd };

				const pairEnd = source[end] === "(" ? source.indexOf(")", end) : -1;

				if (pairEnd !== -1) {
					pairs.push(end);
					end = pairEnd + 1;
				} else if (source[end] !== "\\") {
					if (ANY_WHITE_SPACE.test(source[end] ?? "")) break;
					end++;
				} else if (NOT_LINE_BREAK.test(source[end + 1] ?? "")) {
					end += 2;
				} else {
					break;
				}
			}

			const pair = pairs.pop();
			if (pair === undefined) break;

			limit = source.indexOf(")", pair) + 1;
			end = pair + 1;
		}

		// No address: the white space after the bracket is that before a title
		const titled = match(LINK_TARGET_CLOSING, source, textEnd + 2);
		if (titled) return { length: textEnd + 2 + titled[0].length - position, target: "", textEnd };
	}

	return null;
}

// `( *(#{1,3})[\t ]+)(?!#)[^\n]+?(#*[\t ]*)(?=\n|$)` and `( *-#[\t ]+)(?!-#)[^\n]+?([\t ]*)(?=\n|$)`, without the
// backtracking: text that would be empty or start with `mark` starts at the last white space before it instead
function matchLine(opening: RegExp, source: string, position: number, mark: string) {
	const opened = match(opening, source, position);
	if (!opened) return null;

	const lineEnd = source.indexOf("\n", position);
	const end = lineEnd === -1 ? source.length : lineEnd;
	let start = position + opened[0].length;

	if (start === end || source.startsWith(mark, start)) {
		if (!WHITE_SPACE.test(source[start - 2] ?? "")) return null;
		start--;
	}

	let trailing = end;
	while (trailing > start + 1 && WHITE_SPACE.test(source[trailing - 1] ?? "")) trailing--;
	if (mark === "#") while (trailing > start + 1 && source[trailing - 1] === "#") trailing--;

	return {
		length: end - position,
		level: opened[1]?.length ?? 0,
		prefixLength: start - position,
		trailingLength: end - trailing,
	};
}

// `(`+)[\s\S]*?[^`]\1(?!`)`, without the backtracking: the longest later run of backticks that is not longer than
// these closes the code, and the first of those. With no ticks, nothing does, and the length is that of the run.
function matchInlineCode(source: string, position: number) {
	let opening = position;
	while (source[opening] === "`") opening++;

	const most = opening - position;
	let ticks = 0;
	let closing = -1;

	for (let index = source.indexOf("`", opening); index !== -1 && ticks < most; index = source.indexOf("`", index)) {
		const start = index;
		while (source[index] === "`") index++;

		if (index - start > ticks && index - start <= most) {
			ticks = index - start;
			closing = start;
		}
	}

	return { length: ticks > 0 ? closing + ticks - position : most, ticks };
}

function match(pattern: RegExp, source: string, position: number) {
	pattern.lastIndex = position;
	return pattern.exec(source);
}

function fillSpan(context: ParseContext, start: number, length: number, open: number, close: number, style: number) {
	context.spans?.push({ close, end: start + length, open, start, style });
	fill(context, start, length, style);
	fill(context, start, open, MarkdownStyle.marker);
	fill(context, start + length - close, close, MarkdownStyle.marker);
}

function fill({ styles }: ParseContext, start: number, length: number, style: number) {
	if (!styles) return;

	for (let index = start; index < start + length; index++) {
		styles[index] = (styles[index] ?? 0) | style;
	}
}
