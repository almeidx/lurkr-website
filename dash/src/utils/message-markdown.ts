import type { MessageSegment, MessageToken } from "@/utils/message-tokens.ts";

// Bit flags, so that a range can carry every style that covers it
export const MarkdownStyle = {
	bold: 1,
	code: 16,
	codeBlock: 32,
	heading1: 128,
	heading2: 256,
	heading3: 512,
	italic: 2,
	// The syntax itself, as opposed to the text it styles
	marker: 4096,
	quote: 2048,
	// The `> ` or `>>> ` of a quote, which draws its bar
	quotePrefix: 8192,
	spoiler: 64,
	strikethrough: 8,
	subtext: 1024,
	underline: 4,
} as const;

// `full` is a message or an embed's description. `no-headings` is the value of an embed's field, where Discord shows
// a `# ` as it is written. `inline` is an embed's title or the name of a field, where it also leaves out the rest of
// what starts a line (subtext, quotes) and code blocks.
export type MarkdownMode = "full" | "inline" | "no-headings" | "off";

export interface MarkdownRange {
	readonly end: number;
	readonly start: number;
	readonly styles: number;
}

export type MessagePiece =
	| { readonly styles: number; readonly text: string; readonly type: "text" }
	| { readonly token: MessageToken; readonly type: "token" }
	| { readonly type: "break" };

interface ParseContext {
	readonly blocks: boolean;
	readonly headings: boolean;
	readonly styles: Uint16Array;
	readonly text: string;
}

// The rules of Discord's parser, a fork of simple-markdown, as sticky patterns. A rule is tried where its first
// character is, on the text it is nested in: what closes an outer rule is not there to look ahead at.
const QUOTE = /( *>>> )[\s\S]*| *> [^\n]*(?:\n *> [^\n]*)*\n?/y;
const QUOTE_PREFIX = / *> /y;
const HEADING = /( *(#{1,3})[\t ]+)(?!#)[^\n]+?(#*[\t ]*)(?=\n|$)/y;
const SUBTEXT = /( *-#[\t ]+)(?!-#)[^\n]+?([\t ]*)(?=\n|$)/y;
const CODE_BLOCK = /(```(?:[\w#+.-]+?\n)?)\n*[^\n][\s\S]*?\n*```/y;
const INLINE_CODE = /(`+)[\s\S]*?[^`]\1(?!`)/y;
const ESCAPABLE = /[^\dA-Za-z\s]/;
const BOLD = /\*\*(?:\\[\s\S]|[^\\])+?\*\*(?!\*)/y;
const UNDERLINE = /__(?:\\[\s\S]|[^\\])+?__(?!_)/y;
const ITALIC_STAR = /\*(?=\S)(?:\*\*|\\[\s\S]|\s+(?:\\[\s\S]|[^\s*\\]|\*\*)|[^\s*\\])+?\*(?!\*)/y;
// Discord's pattern has a word boundary on both sides: an underscore inside a word, or at the end of one, opens
// nothing, and one that a word follows closes nothing. The one before is checked where the rule is tried, as the
// pattern cannot look behind the text a rule is nested in.
const ITALIC_UNDERSCORE = /_(?:__|\\[\s\S]|[^\\_])+?_\b/y;
const WORD_CHARACTER = /\w/;
const ONLY_MARKERS = /^(?:\*+|_+)$/;
const STRIKETHROUGH = /~~[\s\S]+?~~(?!_)/y;
const SPOILER = /\|\|[\s\S]+?\|\|/y;

const MAY_HAVE_MARKDOWN = /[*_`|~]|^ *(?:#{1,3}[\t ]|-#[\t ]|>)/m;

// Stands for a token where the rules look at characters: not a word character, not white space, not a marker
const TOKEN_FILLER = "\uFFFC";

const HEADINGS = [MarkdownStyle.heading1, MarkdownStyle.heading2, MarkdownStyle.heading3];

export function markdownRanges(text: string, mode: MarkdownMode = "full"): MarkdownRange[] {
	if (mode === "off" || !MAY_HAVE_MARKDOWN.test(text)) return [];

	const styles = new Uint16Array(text.length);
	parse(text, 0, false, { blocks: mode !== "inline", headings: mode === "full", styles, text });

	const ranges: MarkdownRange[] = [];
	let start = 0;

	for (let index = 1; index <= text.length; index++) {
		if (index === text.length || styles[index] !== styles[start]) {
			const style = styles[start];
			if (style) ranges.push({ end: index, start, styles: style });
			start = index;
		}
	}

	return ranges;
}

// What the editor shows, in order: the tokens, the line breaks and the text between them, cut where its style changes
export function messagePieces(segments: readonly MessageSegment[], mode: MarkdownMode = "full"): MessagePiece[] {
	let masked = "";

	for (const segment of segments) {
		masked += segment.type === "text" ? segment.text : TOKEN_FILLER.repeat(tokenLength(segment));
	}

	const ranges = markdownRanges(masked, mode);
	const pieces: MessagePiece[] = [];
	let rangeIndex = 0;
	let offset = 0;

	for (const segment of segments) {
		if (segment.type !== "text") {
			pieces.push({ token: segment, type: "token" });
			offset += tokenLength(segment);
			continue;
		}

		const { text } = segment;
		const segmentStart = offset;
		let position = 0;

		while (position < text.length) {
			if (text[position] === "\n") {
				pieces.push({ type: "break" });
				position++;
				continue;
			}

			offset = segmentStart + position;
			while ((ranges[rangeIndex]?.end ?? Infinity) <= offset) rangeIndex++;

			const range = ranges[rangeIndex];
			const isStyled = range !== undefined && range.start <= offset;
			const lineEnd = text.indexOf("\n", position);
			const end = Math.min(
				lineEnd === -1 ? text.length : lineEnd,
				(isStyled ? range.end : (range?.start ?? Infinity)) - segmentStart,
			);

			pieces.push({ styles: isStyled ? range.styles : 0, text: text.slice(position, end), type: "text" });
			position = end;
		}

		offset = segmentStart + text.length;
	}

	return pieces;
}

function tokenLength(token: MessageToken): number {
	switch (token.type) {
		case "emoji":
			// `<:name:id>`, with an `a` before the first colon when animated
			return token.name.length + token.id.length + (token.animated ? 5 : 4);

		case "role":
			return token.id.length + 4;

		case "placeholder":
			return token.name.length;

		case "unicodeEmoji":
			return token.text.length;
	}
}

function parse(source: string, base: number, inQuote: boolean, context: ParseContext, startsLine = false) {
	let position = 0;

	while (position < source.length) {
		const isLineStart =
			position === 0 ? startsLine || base === 0 || context.text[base - 1] === "\n" : source[position - 1] === "\n";

		if (context.blocks && isLineStart) {
			if (inQuote) {
				const prefix = match(QUOTE_PREFIX, source, position);

				if (prefix) {
					fill(context, base + position, prefix[0].length, MarkdownStyle.marker | MarkdownStyle.quotePrefix);
					position += prefix[0].length;
				}
			} else {
				const quote = match(QUOTE, source, position);

				if (quote) {
					// `>>> ` quotes the rest of the message: `> ` its line, and each one below that starts with it
					const prefixLength = quote[1]?.length ?? 0;
					fill(context, base + position, quote[0].length, MarkdownStyle.quote);
					fill(context, base + position, prefixLength, MarkdownStyle.marker | MarkdownStyle.quotePrefix);
					parse(quote[0].slice(prefixLength), base + position + prefixLength, true, context, true);
					position += quote[0].length;
					continue;
				}
			}

			const heading = context.headings ? match(HEADING, source, position) : null;
			const line = heading ?? match(SUBTEXT, source, position);

			if (line) {
				const prefixLength = line[1]?.length ?? 0;
				const trailingLength = (heading ? heading[3] : line[2])?.length ?? 0;
				const style = heading ? (HEADINGS[(heading[2]?.length ?? 1) - 1] ?? 0) : MarkdownStyle.subtext;
				fill(context, base + position, line[0].length, style);
				fill(context, base + position, prefixLength, MarkdownStyle.marker);
				fill(context, base + position + line[0].length - trailingLength, trailingLength, MarkdownStyle.marker);
				parse(
					line[0].slice(prefixLength, line[0].length - trailingLength),
					base + position + prefixLength,
					inQuote,
					context,
				);
				position += line[0].length;
				continue;
			}
		}

		position += parseInline(source, position, base, inQuote, context);
	}
}

// How many characters the rule that starts here takes: one when none does
function parseInline(source: string, position: number, base: number, inQuote: boolean, context: ParseContext) {
	switch (source[position]) {
		case "\\":
			return ESCAPABLE.test(source[position + 1] ?? "") ? 2 : 1;

		case "`": {
			const block = context.blocks ? match(CODE_BLOCK, source, position) : null;

			if (block) {
				fill(context, base + position, block[0].length, MarkdownStyle.codeBlock);
				// The fence, and the language after it
				fill(context, base + position, block[1]?.length ?? 3, MarkdownStyle.marker);
				fill(context, base + position + block[0].length - 3, 3, MarkdownStyle.marker);
				return block[0].length;
			}

			const code = match(INLINE_CODE, source, position);
			if (!code) return 1;

			const ticks = code[1]?.length ?? 0;
			fill(context, base + position, code[0].length, MarkdownStyle.code);
			fill(context, base + position, ticks, MarkdownStyle.marker);
			fill(context, base + position + code[0].length - ticks, ticks, MarkdownStyle.marker);
			return code[0].length;
		}

		case "*": {
			const bold = match(BOLD, source, position);
			const stars = match(ITALIC_STAR, source, position);
			// Only asterisks, as in the empty pair a shortcut inserts, style nothing
			const italic = stars && ONLY_MARKERS.test(stars[0]) ? null : stars;
			// The longer one wins, and italic when they are as long: `***both***` is italic around bold
			return italic && italic[0].length >= (bold?.[0].length ?? 0)
				? wrap(source, position, base, inQuote, context, italic[0], 1, MarkdownStyle.italic)
				: wrap(source, position, base, inQuote, context, bold?.[0], 2, MarkdownStyle.bold);
		}

		case "_": {
			const underline = match(UNDERLINE, source, position);
			const opens = !WORD_CHARACTER.test(context.text[base + position - 1] ?? "");
			const underscores = opens ? match(ITALIC_UNDERSCORE, source, position) : null;
			const italic = underscores && ONLY_MARKERS.test(underscores[0]) ? null : underscores;
			return italic && italic[0].length >= (underline?.[0].length ?? 0)
				? wrap(source, position, base, inQuote, context, italic[0], 1, MarkdownStyle.italic)
				: wrap(source, position, base, inQuote, context, underline?.[0], 2, MarkdownStyle.underline);
		}

		case "~":
			return wrap(
				source,
				position,
				base,
				inQuote,
				context,
				match(STRIKETHROUGH, source, position)?.[0],
				2,
				MarkdownStyle.strikethrough,
			);

		case "|":
			return wrap(
				source,
				position,
				base,
				inQuote,
				context,
				match(SPOILER, source, position)?.[0],
				2,
				MarkdownStyle.spoiler,
			);

		default:
			return 1;
	}
}

function wrap(
	source: string,
	position: number,
	base: number,
	inQuote: boolean,
	context: ParseContext,
	whole: string | undefined,
	markerLength: number,
	style: number,
) {
	if (whole === undefined) return 1;

	fill(context, base + position, whole.length, style);
	fill(context, base + position, markerLength, MarkdownStyle.marker);
	fill(context, base + position + whole.length - markerLength, markerLength, MarkdownStyle.marker);
	parse(whole.slice(markerLength, whole.length - markerLength), base + position + markerLength, inQuote, context);
	return whole.length;
}

function match(pattern: RegExp, source: string, position: number) {
	pattern.lastIndex = position;
	return pattern.exec(source);
}

function fill(context: ParseContext, start: number, length: number, style: number) {
	for (let index = start; index < start + length; index++) {
		context.styles[index] = (context.styles[index] ?? 0) | style;
	}
}
