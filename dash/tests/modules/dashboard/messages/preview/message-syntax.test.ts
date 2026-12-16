import { iter, parse } from "@discord/markdown-wasm";
import { describe, expect, it } from "vitest";
import { MESSAGE_FORMATS } from "../../../../../src/modules/dashboard/messages/message-format.ts";
import {
	isJumbo,
	type MarkupFormat,
	messageSyntax,
} from "../../../../../src/modules/dashboard/messages/preview/message-syntax.ts";

const EMOJI = "<:icon_levelup:1086286977118261318>";

// The library's types leave out the paragraphs and the texts it yields
function nodes(source: string, format: MarkupFormat) {
	return [...iter(parse(source, messageSyntax(format)))] as { type: string; value?: unknown }[];
}

// What Discord's parser finds in a text when asked for the syntax of a field, other than paragraphs of text
function found(source: string, format: MarkupFormat): string[] {
	return nodes(source, format)
		.map(({ type, value }) =>
			type === "mention" || type === "emoji" ? `${type}:${(value as { type: string }).type}` : type,
		)
		.filter((type) => type !== "paragraph" && type !== "text");
}

function text(source: string, format: MarkupFormat): string {
	return nodes(source, format)
		.filter((node) => node.type === "text")
		.map((node) => node.value)
		.join("|");
}

describe("messageSyntax", () => {
	const inline = "**b** *i* __u__ ~~s~~ ||x|| `c`";
	const inlineNodes = ["bold", "italic", "underline", "strikethrough", "spoiler", "code"];

	it("asks for everything Discord renders in a message and in the description of an embed", () => {
		expect(found(inline, MESSAGE_FORMATS.content)).toEqual(inlineNodes);
		expect(found("# one\n## two\n-# small\n> quote\n- item\n1. first", MESSAGE_FORMATS.content)).toEqual([
			"heading",
			"heading",
			"subtext",
			"quote",
			"list",
			"list",
		]);
		expect(found("```js\ncode\n```", MESSAGE_FORMATS.content)).toEqual(["code_block"]);
		expect(found("[masked](https://lurkr.gg) https://lurkr.gg <https://lurkr.gg>", MESSAGE_FORMATS.content)).toEqual([
			"link",
			"link",
			"link",
		]);
		expect(found(`${EMOJI} 👍 :tada: <t:1700000000:R>`, MESSAGE_FORMATS.content)).toEqual([
			"emoji:custom",
			"emoji:unicode",
			"emoji:unicode",
			"timestamp",
		]);
		expect(found("<@&1> <@2> <#3>", MESSAGE_FORMATS.content)).toEqual([
			"mention:role",
			"mention:user",
			"mention:channel",
		]);
	});

	it("leaves as written the mentions the preview has no name for, and the ones the bot does not ping", () => {
		const mentions = "@everyone @here </rank:1> <id:customize>";

		expect(found(mentions, MESSAGE_FORMATS.content)).toEqual([]);
		expect(text(mentions, MESSAGE_FORMATS.content)).toBe(mentions);
	});

	it("asks for no heading in the value of a field", () => {
		expect(found("# one\n-# small\n> quote\n- item", MESSAGE_FORMATS.fieldValue)).toEqual(["subtext", "quote", "list"]);
		expect(text("# one", MESSAGE_FORMATS.fieldValue)).toBe("# one");
		expect(found(`[masked](https://lurkr.gg) ${EMOJI} <@&1>`, MESSAGE_FORMATS.fieldValue)).toEqual([
			"link",
			"emoji:custom",
			"mention:role",
		]);
	});

	it("asks for the styles within a line and the emojis alone in a title and in the name of a field", () => {
		expect(found(`${inline} ${EMOJI} 👍`, MESSAGE_FORMATS.title)).toEqual([
			...inlineNodes,
			"emoji:custom",
			"emoji:unicode",
		]);

		const blocks =
			"# one\n-# small\n> quote\n- item\n[masked](https://lurkr.gg) https://lurkr.gg <@&1> <@2> <t:1700000000>";

		expect(found(blocks, MESSAGE_FORMATS.title)).toEqual([]);
		expect(text(blocks, MESSAGE_FORMATS.title)).toBe(blocks.replaceAll("\n", "|"));
	});
});

describe("isJumbo", () => {
	const jumbo = (source: string) => isJumbo(parse(source, messageSyntax(MESSAGE_FORMATS.content)));

	it("is a message of emojis and nothing else", () => {
		expect(jumbo("👍")).toBe(true);
		expect(jumbo(`${EMOJI} 👍\n\n:tada:  `)).toBe(true);
		expect(jumbo("👍 nice")).toBe(false);
		expect(jumbo("# 👍")).toBe(false);
		expect(jumbo("**👍**")).toBe(false);
		expect(jumbo("")).toBe(false);
		expect(jumbo(" \n ")).toBe(false);
	});

	it("is at most 30 emojis", () => {
		expect(jumbo("👍".repeat(30))).toBe(true);
		expect(jumbo("👍".repeat(31))).toBe(false);
	});
});
