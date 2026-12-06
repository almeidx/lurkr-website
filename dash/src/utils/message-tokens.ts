import type { Snowflake } from "@/utils/discord-cdn.ts";
import { MESSAGE_FORMATS, type MessageFormat } from "@/utils/message-format.ts";

export interface MessagePlaceholder {
	readonly description: string;
	readonly example: string;
	readonly name: string;
}

export type MessageToken =
	| { readonly animated: boolean; readonly id: Snowflake; readonly name: string; readonly type: "emoji" }
	| { readonly id: Snowflake; readonly type: "role" }
	| { readonly name: string; readonly type: "placeholder" };

export type MessageSegment = MessageToken | { readonly text: string; readonly type: "text" };

export type AutocompleteTrigger = ":" | "@" | "{";

export interface AutocompleteQuery {
	readonly query: string;
	readonly start: number;
	readonly trigger: AutocompleteTrigger;
}

const TOKEN_PATTERN = /<(a?):(\w+):(\d+)>|<@&(\d+)>|\{[^\s{}]+\}/g;

const WORD_CHARACTER = /\w/;

const QUERY_PATTERNS = {
	":": /^\w{2,}$/,
	"@": /^(?:\S.*)?$/,
	"{": /^[\w.]*$/,
} satisfies Record<AutocompleteTrigger, RegExp>;

// A code is a token only where Discord renders it as one: elsewhere it is the text Discord shows it as
export function parseMessage(
	message: string,
	placeholders: ReadonlySet<string>,
	format: MessageFormat = MESSAGE_FORMATS.content,
): MessageSegment[] {
	const segments: MessageSegment[] = [];
	let textStart = 0;

	for (const match of message.matchAll(TOKEN_PATTERN)) {
		const token = matchToToken(match, placeholders, format);
		if (!token) continue;

		if (match.index > textStart) {
			segments.push({ text: message.slice(textStart, match.index), type: "text" });
		}

		segments.push(token);
		textStart = match.index + match[0].length;
	}

	if (textStart < message.length) {
		segments.push({ text: message.slice(textStart), type: "text" });
	}

	return segments;
}

export function serializeMessage(segments: readonly MessageSegment[]): string {
	let message = "";

	for (const segment of segments) {
		message += segment.type === "text" ? segment.text : tokenCode(segment);
	}

	return message;
}

export function tokenCode(token: MessageToken): string {
	switch (token.type) {
		case "emoji":
			return `<${token.animated ? "a" : ""}:${token.name}:${token.id}>`;

		case "role":
			return `<@&${token.id}>`;

		case "placeholder":
			return token.name;
	}
}

// What a `<textarea>` does to the line breaks of its value
export function normalizeNewlines(text: string): string {
	return text.includes("\r") ? text.replaceAll(/\r\n?/g, "\n") : text;
}

// `:` needs two characters, and neither it nor `@` opens inside a word, so that a time, a URL or an email address
// does not open the menu. `:` does not open inside a code typed by hand either.
export function findAutocompleteQuery(textBeforeCaret: string): AutocompleteQuery | null {
	for (let start = textBeforeCaret.length - 1; start >= 0; start--) {
		const trigger = textBeforeCaret[start];

		if (trigger === ":" || trigger === "@" || trigger === "{") {
			const query = textBeforeCaret.slice(start + 1);
			const previous = textBeforeCaret[start - 1] ?? " ";
			const opens =
				trigger === "{" ||
				!(WORD_CHARACTER.test(previous) || (trigger === ":" && (previous === "<" || previous === ":")));

			return opens && QUERY_PATTERNS[trigger].test(query) ? { query, start, trigger } : null;
		}
	}

	return null;
}

function matchToToken(
	match: RegExpExecArray,
	placeholders: ReadonlySet<string>,
	format: MessageFormat,
): MessageToken | null {
	const [code, animated, emojiName, emojiId, roleId] = match;

	if (emojiName !== undefined && emojiId !== undefined) {
		return format.emojis ? { animated: animated === "a", id: emojiId, name: emojiName, type: "emoji" } : null;
	}

	if (roleId !== undefined) {
		return format.roles ? { id: roleId, type: "role" } : null;
	}

	return placeholders.has(code) ? { name: code, type: "placeholder" } : null;
}
