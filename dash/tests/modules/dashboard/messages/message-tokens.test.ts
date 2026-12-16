import { describe, expect, it } from "vitest";
import { MESSAGE_FORMATS } from "../../../../src/modules/dashboard/messages/message-format.ts";
import {
	findAutocompleteQuery,
	locateOffset,
	type MessageSegment,
	normalizeNewlines,
	parseMessage,
	tokenCode,
} from "../../../../src/modules/dashboard/messages/message-tokens.ts";

const placeholders = new Set(["{user}", "{user.username}", "{level}"]);
const parse = (message: string) => parseMessage(message, placeholders);
const text = (text: string) => ({ text, type: "text" });
const serialize = (segments: readonly MessageSegment[]) =>
	segments.map((segment) => (segment.type === "text" ? segment.text : tokenCode(segment))).join("");

describe("parseMessage", () => {
	it("splits a message into its text and its codes", () => {
		expect(parse("<:up:123> {user} reached **{level}**, <@&456>!\n<a:party:789>")).toEqual([
			{ animated: false, id: "123", name: "up", type: "emoji" },
			text(" "),
			{ name: "{user}", type: "placeholder" },
			text(" reached **"),
			{ name: "{level}", type: "placeholder" },
			text("**, "),
			{ id: "456", type: "role" },
			text("!\n"),
			{ animated: true, id: "789", name: "party", type: "emoji" },
		]);
	});

	it("keeps consecutive codes apart, with no text between them", () => {
		expect(parse("{user}{level}<@&1><:a:2>")).toEqual([
			{ name: "{user}", type: "placeholder" },
			{ name: "{level}", type: "placeholder" },
			{ id: "1", type: "role" },
			{ animated: false, id: "2", name: "a", type: "emoji" },
		]);
	});

	it("takes an emoji or a role with any id, known to the server or not", () => {
		expect(parse("<:from_elsewhere:1>")).toEqual([{ animated: false, id: "1", name: "from_elsewhere", type: "emoji" }]);
		expect(parse("<@&99999999999999999999>")).toEqual([{ id: "99999999999999999999", type: "role" }]);
	});

	it("leaves a placeholder the message does not have as text", () => {
		expect(parse("{nope} {#level}yes{/level} {guild.name}")).toEqual([text("{nope} {#level}yes{/level} {guild.name}")]);
	});

	it("leaves what opens and closes a section of the bot's templates as text, around the placeholders inside it", () => {
		expect(parse("{#level.10}Ten, {user}!{/level.10}{^level.10}Level {level}{/level.10}{!a note}")).toEqual([
			text("{#level.10}Ten, "),
			{ name: "{user}", type: "placeholder" },
			text("!{/level.10}{^level.10}Level "),
			{ name: "{level}", type: "placeholder" },
			text("{/level.10}{!a note}"),
		]);
	});

	it("takes a standard emoji whole, as one token, where emojis are drawn", () => {
		const emoji = (text: string) => ({ text, type: "unicodeEmoji" });
		const message = "a 👍🏽 👨\u200D👩\u200D👧\u200D👦🇵🇹 1\uFE0F\u20E3 © ©\uFE0F 1 {user}";
		const segments = [
			text("a "),
			emoji("👍🏽"),
			text(" "),
			emoji("👨\u200D👩\u200D👧\u200D👦"),
			emoji("🇵🇹"),
			text(" "),
			emoji("1\uFE0F\u20E3"),
			text(" © "),
			emoji("©\uFE0F"),
			text(" 1 "),
			{ name: "{user}", type: "placeholder" },
		];

		expect(parse(message)).toEqual(segments);
		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.fieldValue)).toEqual(segments);
		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.title)).toEqual(segments);
		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.plain)).toEqual([
			text(message.slice(0, -"{user}".length)),
			{ name: "{user}", type: "placeholder" },
		]);
	});

	it("finds a code or an emoji inside braces that are no placeholder", () => {
		expect(parse("{👍}{<@&1>}{a<:up:2>}")).toEqual([
			text("{"),
			{ text: "👍", type: "unicodeEmoji" },
			text("}{"),
			{ id: "1", type: "role" },
			text("}{a"),
			{ animated: false, id: "2", name: "up", type: "emoji" },
			text("}"),
		]);
	});

	it("finds a placeholder inside other braces", () => {
		expect(parse("{{user}} {x{level}")).toEqual([
			text("{"),
			{ name: "{user}", type: "placeholder" },
			text("} {x"),
			{ name: "{level}", type: "placeholder" },
		]);
	});

	it.each([
		"<:name:>",
		"<:name:12",
		"<::12>",
		"<b:name:12>",
		"<:na me:12>",
		"<:name:1a>",
		"<@&>",
		"<@&12",
		"<@12>",
		"<@!12>",
		"<#12>",
		"{user",
		"user}",
		"{ user }",
		"{User}",
		"{}",
	])("leaves the incomplete or unknown code %j as text", (code) => {
		expect(parse(code)).toEqual([text(code)]);
	});

	it("returns nothing for an empty message", () => {
		expect(parse("")).toEqual([]);
	});

	it("leaves the codes Discord does not render in a field as the text it shows them as", () => {
		const message = "<:up:123> {user} <@&456> <a:party:789>";

		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.title)).toEqual([
			{ animated: false, id: "123", name: "up", type: "emoji" },
			text(" "),
			{ name: "{user}", type: "placeholder" },
			text(" <@&456> "),
			{ animated: true, id: "789", name: "party", type: "emoji" },
		]);
		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.plain)).toEqual([
			text("<:up:123> "),
			{ name: "{user}", type: "placeholder" },
			text(" <@&456> <a:party:789>"),
		]);
		expect(parseMessage(message, placeholders, MESSAGE_FORMATS.fieldValue)).toEqual(parse(message));
	});

	it("finds a placeholder inside a code that is text in the field", () => {
		expect(parseMessage("<:{user}:1><@&{level}>", placeholders, MESSAGE_FORMATS.plain)).toEqual([
			text("<:"),
			{ name: "{user}", type: "placeholder" },
			text(":1><@&"),
			{ name: "{level}", type: "placeholder" },
			text(">"),
		]);
	});
});

describe("tokenCode", () => {
	it.each([
		"",
		" ",
		"\n",
		"\n\n\n",
		"  leading and trailing  ",
		"\n\nblank lines around\n\n",
		"windows\r\nline\rbreaks",
		"tab\tseparated",
		"{user}",
		"{user}{user}{level}",
		"<:a:1><:a:1><a:b:2><@&3><@&3>",
		"<:up:123> {user} reached **{level}**, <@&456>!\n<a:party:789>",
		"{user.username} {user.name} {user.} {.user}",
		"{{user}} {{{level}}} {user}} {{user}",
		"<<:a:1>> <:a:1 <:a:<:b:2>:3> <@&<@&4>>",
		"<a:a:1> <a::1> <aa:b:1> <:a:01> <@&007>",
		"{#roleRewardNames}You gained {roleRewardNames}!{/roleRewardNames}",
		"emoji 🎉 and flags 🇵🇹 and a family 👨‍👩‍👧‍👦 next to {user}🎉<:a:1>",
		"\u0000\u200B\uFEFF {user}\u2028{level}",
		"\uD83C {user} \uDF89",
		"https://example.com/{user}?a=<@&1>#:tada:",
		"12:30 a@b.c { } <> <:> <@&> {}",
	])("returns %j as it was parsed, whatever the field renders", (message) => {
		for (const format of Object.values(MESSAGE_FORMATS)) {
			expect(serialize(parseMessage(message, placeholders, format))).toBe(message);
		}
	});

	it("returns any mix of codes, partial codes and text as it was parsed", () => {
		const fragments = [
			"<",
			">",
			":",
			"@",
			"&",
			"{",
			"}",
			"a",
			"1",
			"_",
			".",
			" ",
			"\n",
			"\r",
			"\t",
			"<:a:1>",
			"<a:b:2>",
			"<@&3>",
			"{user}",
			"{level}",
			"{user.username}",
			"{nope}",
			"<:a:",
			"<@&",
			"{user",
			"🎉",
			"👍",
			"🏽",
			"👨",
			"👧",
			"\u200D",
			"\uFE0F",
			"\uFE0E",
			"\u20E3",
			"🇵",
			"🇹",
			"❤",
			"🔥",
			"©",
			"#",
		];
		let seed = 19;

		for (let run = 0; run < 2000; run++) {
			let message = "";

			for (let length = 0; length < 12; length++) {
				seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
				message += fragments[seed % fragments.length];
			}

			for (const format of Object.values(MESSAGE_FORMATS)) {
				const segments = parseMessage(message, placeholders, format);

				expect(serialize(segments)).toBe(message);
				// Text is never split in two, nor empty: what the editor shows is the same however the message was built
				expect(segments.some((segment) => segment.type === "text" && segment.text === "")).toBe(false);
				expect(segments.some((segment, index) => segment.type === "text" && segments[index + 1]?.type === "text")).toBe(
					false,
				);
				expect(segments.some((segment) => segment.type === "emoji" && !format.emojis)).toBe(false);
				expect(segments.some((segment) => segment.type === "unicodeEmoji" && !format.emojis)).toBe(false);
				expect(segments.some((segment) => segment.type === "role" && !format.roles)).toBe(false);
			}
		}
	});
});

describe("locateOffset", () => {
	const textNode = (size: number) => ({ isText: true, size });
	const token = (size: number) => ({ isText: false, size });
	// `{user} tail`, then a line break and `<@&1>`
	const nodes = [token(6), textNode(5), token(1), token(5)];

	it("finds the text node an offset is in, and how far in", () => {
		expect(locateOffset([textNode(3), token(6), textNode(4)], 2)).toEqual({ index: 0, offset: 2, type: "text" });
		expect(locateOffset(nodes, 8)).toEqual({ index: 1, offset: 2, type: "text" });
		expect(locateOffset([textNode(3), token(6), textNode(4)], 11)).toEqual({ index: 2, offset: 2, type: "text" });
	});

	it("takes the end of a text node over the start of what follows it", () => {
		expect(locateOffset([textNode(3), textNode(4)], 3)).toEqual({ index: 0, offset: 3, type: "text" });
		expect(locateOffset(nodes, 11)).toEqual({ index: 1, offset: 5, type: "text" });
	});

	it("takes the start of a text node that follows a token", () => {
		expect(locateOffset(nodes, 6)).toEqual({ index: 1, offset: 0, type: "text" });
	});

	it("puts an offset before a token, or between two, between the nodes", () => {
		expect(locateOffset(nodes, 0)).toEqual({ index: 0, type: "between" });
		expect(locateOffset(nodes, 12)).toEqual({ index: 3, type: "between" });
		expect(locateOffset([token(6), token(6)], 6)).toEqual({ index: 1, type: "between" });
	});

	it("puts an offset inside a token before it, never at a negative place in the text after it", () => {
		expect(locateOffset(nodes, 3)).toEqual({ index: 0, type: "between" });
		expect(locateOffset(nodes, 14)).toEqual({ index: 3, type: "between" });
		expect(locateOffset([textNode(2), token(6), textNode(4)], 5)).toEqual({ index: 1, type: "between" });
	});

	it("keeps an offset that is out of the text at one of its ends", () => {
		expect(locateOffset(nodes, 99)).toEqual({ index: 4, type: "between" });
		expect(locateOffset(nodes, -4)).toEqual({ index: 0, type: "between" });
		expect(locateOffset([textNode(3)], -1)).toEqual({ index: 0, offset: 0, type: "text" });
		expect(locateOffset([], 0)).toEqual({ index: 0, type: "between" });
	});

	it("never returns a place outside a text node, for any offset", () => {
		const line = [textNode(2), token(6), textNode(0), token(1), textNode(4), token(21)];

		for (let offset = -2; offset < 40; offset++) {
			const location = locateOffset(line, offset);

			if (location.type === "text") {
				expect(location.offset).toBeGreaterThanOrEqual(0);
				expect(location.offset).toBeLessThanOrEqual(line[location.index]?.size ?? -1);
			} else {
				expect(location.index).toBeLessThanOrEqual(line.length);
			}
		}
	});
});

describe("normalizeNewlines", () => {
	it("turns every kind of line break into a line feed, as a textarea does", () => {
		expect(normalizeNewlines("a\r\nb\rc\nd\r\n\r\ne\r")).toBe("a\nb\nc\nd\n\ne\n");
	});

	it("leaves the other white space alone", () => {
		expect(normalizeNewlines(" a\t\n\n b ")).toBe(" a\t\n\n b ");
	});
});

describe("findAutocompleteQuery", () => {
	it.each([
		["@", { query: "", start: 0, trigger: "@" }],
		["hi @mod", { query: "mod", start: 3, trigger: "@" }],
		["hi @Level 5", { query: "Level 5", start: 3, trigger: "@" }],
		["(@a", { query: "a", start: 1, trigger: "@" }],
		["{", { query: "", start: 0, trigger: "{" }],
		["level{user.na", { query: "user.na", start: 5, trigger: "{" }],
		["**{le", { query: "le", start: 2, trigger: "{" }],
		[":pa", { query: "pa", start: 0, trigger: ":" }],
		["yay :icon_le", { query: "icon_le", start: 4, trigger: ":" }],
		["@mod :pa", { query: "pa", start: 5, trigger: ":" }],
		["{user @mo", { query: "mo", start: 6, trigger: "@" }],
	] as const)("finds the query in %j", (textBeforeCaret, query) => {
		expect(findAutocompleteQuery(textBeforeCaret)).toEqual(query);
	});

	it.each([
		"",
		"plain text",
		// One colon, or one character after it, is not an emoji yet
		":",
		":p",
		"at 12:30",
		"https://example.com",
		"see: more",
		// A code typed by hand
		"<:pa",
		"<a:pa",
		"<:party:",
		// An email address, a mention after a space, a closed placeholder
		"me@example",
		"@ mod",
		"{user} ",
		// What opens and closes a section, which is no placeholder
		"{#level",
		"{/level",
		"{^level",
	])("finds no query in %j", (textBeforeCaret) => {
		expect(findAutocompleteQuery(textBeforeCaret)).toBeNull();
	});
});
