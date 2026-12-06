import { describe, expect, it } from "vitest";
import { MESSAGE_FORMATS, type MessageFormat } from "@/utils/message-format.ts";
import { MarkdownStyle } from "@/utils/message-markdown.ts";
import { parseMessage, tokenCode } from "@/utils/message-tokens.ts";
import { isJumbo, type MessageNode, messageTree } from "@/utils/message-tree.ts";

const TAGS = new Map<number, string>([
	[MarkdownStyle.bold, "b"],
	[MarkdownStyle.italic, "i"],
	[MarkdownStyle.underline, "u"],
	[MarkdownStyle.strikethrough, "s"],
	[MarkdownStyle.code, "code"],
	[MarkdownStyle.codeBlock, "pre"],
	[MarkdownStyle.spoiler, "spoiler"],
	[MarkdownStyle.heading1, "h1"],
	[MarkdownStyle.heading2, "h2"],
	[MarkdownStyle.heading3, "h3"],
	[MarkdownStyle.subtext, "small"],
	[MarkdownStyle.quote, "quote"],
	[MarkdownStyle.link, "a"],
]);

const tree = (message: string, format: MessageFormat = MESSAGE_FORMATS.content) =>
	messageTree(parseMessage(message, new Set(), format), format.markdown);

// The tree as markup: a token is its code in braces
function markup(nodes: readonly MessageNode[]): string {
	return nodes
		.map((node) => {
			if (node.type === "text") return node.text;
			if (node.type === "token") return `{${tokenCode(node.token)}}`;

			const tag = TAGS.get(node.style);
			return `<${tag}${node.href === undefined ? "" : ` href="${node.href}"`}>${markup(node.children)}</${tag}>`;
		})
		.join("");
}

const rendered = (message: string, format?: MessageFormat) => markup(tree(message, format));

describe("messageTree", () => {
	it.each([
		["**bold**", "<b>bold</b>"],
		["*italic* and _italic_", "<i>italic</i> and <i>italic</i>"],
		["__under__", "<u>under</u>"],
		["~~gone~~", "<s>gone</s>"],
		["`code`", "<code>code</code>"],
		["``a ` b``", "<code>a ` b</code>"],
		["||secret||", "<spoiler>secret</spoiler>"],
		["# One", "<h1>One</h1>"],
		["## Two ##", "<h2>Two </h2>"],
		["### Three", "<h3>Three</h3>"],
		["-# small", "<small>small</small>"],
		["> quote", "<quote>quote</quote>"],
		[">>> all\nof it", "<quote>all\nof it</quote>"],
		["```\ncode\n```", "<pre>code</pre>"],
		["```js\nconst a = 1;\n```", "<pre>const a = 1;</pre>"],
		[String.raw`\*not\* \_this\_`, "*not* _this_"],
	])("renders %j without its markers", (message, expected) => {
		expect(rendered(message)).toBe(expected);
	});

	it("nests the spans that are nested", () => {
		expect(rendered("***both***")).toBe("<i><b>both</b></i>");
		expect(rendered("**a __b__ ~~c~~** d")).toBe("<b>a <u>b</u> <s>c</s></b> d");
		expect(rendered("||**a** `b`||")).toBe("<spoiler><b>a</b> <code>b</code></spoiler>");
		expect(rendered("# A *b*\n> **c**")).toBe("<h1>A <i>b</i></h1><quote><b>c</b></quote>");
	});

	it("keeps two spans that touch apart", () => {
		expect(rendered("||a||||b||")).toBe("<spoiler>a</spoiler><spoiler>b</spoiler>");
	});

	it("takes the line break after a heading, subtext or a code block, as those end their line", () => {
		expect(rendered("# Title\ntext\n\nmore")).toBe("<h1>Title</h1>text\n\nmore");
		expect(rendered("-# small\ntext")).toBe("<small>small</small>text");
		expect(rendered("a\n```\ncode\n```\nb")).toBe("a\n<pre>code</pre>b");
	});

	it("hides the prefix of every line of a quote", () => {
		expect(rendered("> one\n> two\nthree")).toBe("<quote>one\ntwo\n</quote>three");
		expect(rendered("> # Title\n> text")).toBe("<quote><h1>Title</h1>text</quote>");
	});

	it("keeps the tokens, and writes them out inside code", () => {
		expect(rendered("**<:up:1> <@&2>** 👍")).toBe("<b>{<:up:1>} {<@&2>}</b> {👍}");
		expect(rendered("`<:up:1> <@&2> 👍`")).toBe("<code><:up:1> <@&2> 👍</code>");
		expect(rendered("```\n<:up:1>\n```")).toBe("<pre><:up:1></pre>");
		expect(rendered("<:a_b_c:1> _x_")).toBe("{<:a_b_c:1>} <i>x</i>");
	});

	it("renders what the field renders", () => {
		const message = "# Title\n**bold** <@&2> <:up:1>\n> quote";

		expect(rendered(message, MESSAGE_FORMATS.fieldValue)).toBe(
			"# Title\n<b>bold</b> {<@&2>} {<:up:1>}\n<quote>quote</quote>",
		);
		expect(rendered(message, MESSAGE_FORMATS.title)).toBe("# Title\n<b>bold</b> <@&2> {<:up:1>}\n> quote");
		expect(rendered(message, MESSAGE_FORMATS.plain)).toBe(message);
	});

	it("stops nesting spans where no message does", () => {
		const depth = (nodes: readonly MessageNode[]): number =>
			Math.max(0, ...nodes.map((node) => (node.type === "span" ? 1 + depth(node.children) : 0)));
		const nodes = tree(`${"***".repeat(500)}text${"***".repeat(500)}`);

		expect(depth(nodes)).toBe(16);
		expect(markup(nodes)).toContain("text");
	});

	it("leaves text that is no markdown alone", () => {
		expect(rendered("a * b ** c __ d `e")).toBe("a * b ** c __ d `e");
		expect(rendered("snake_case_name")).toBe("snake_case_name");
		expect(rendered("")).toBe("");
	});
});

describe("messageTree links", () => {
	it.each([
		["[text](https://example.com)", '<a href="https://example.com">text</a>'],
		["[a **b**](http://example.com/x)", '<a href="http://example.com/x">a <b>b</b></a>'],
		['[text](https://example.com "a title")', '<a href="https://example.com">text</a>'],
		["[text](<https://example.com>)", '<a href="https://example.com">text</a>'],
		["[a [b] c](https://example.com)", '<a href="https://example.com">a [b] c</a>'],
		[String.raw`[text](https://example.com/a\)b)`, '<a href="https://example.com/a)b">text</a>'],
		["**[text](https://example.com)**", '<b><a href="https://example.com">text</a></b>'],
		["[<:up:1>](https://example.com)", '<a href="https://example.com">{<:up:1>}</a>'],
	])("renders the masked link %j", (message, expected) => {
		expect(rendered(message)).toBe(expected);
	});

	it.each([
		"[text](example.com)",
		"[text](javascript:alert(1))",
		"[text](mailto:a@example.com)",
		"[ ](https://example.com)",
		"[**bold**](example.com)",
		"[https://good.example](https://evil.example)",
	])("leaves %j as it is written: it is no masked link to Discord, and nothing in it is styled", (message) => {
		expect(rendered(message)).toBe(message);
	});

	it("links the address of what is no masked link for want of a bracket", () => {
		expect(rendered("[text] (https://example.org)")).toBe(
			'[text] (<a href="https://example.org">https://example.org</a>)',
		);
	});

	it.each([
		["[a](https://example.com/x(y)z)", '<a href="https://example.com/x(y)z">a</a>'],
		["[a](https://example.com/x(y) z)", '<a href="https://example.com/x(y">a</a> z)'],
		["[a]] b](https://example.com)", '<a href="https://example.com">a]] b</a>'],
		[
			"[a](https://example.com) [b](https://example.org)",
			'<a href="https://example.com">a</a> <a href="https://example.org">b</a>',
		],
		["[a]( https://example.com 'title' )", '<a href="https://example.com">a</a>'],
	])("ends the masked link %j where simple-markdown does", (message, expected) => {
		expect(rendered(message)).toBe(expected);
	});

	it("stays fast on brackets that nothing closes", () => {
		const start = performance.now();

		for (const message of [
			"[a](".repeat(1000),
			`[${"](".repeat(1990)})`,
			`${"[".repeat(1300)}${"]".repeat(1300)}(https://a.b)`,
		]) {
			tree(message);
		}

		expect(performance.now() - start).toBeLessThan(1000);
	});

	it.each([
		[
			"see https://example.com/a_b_c_d now",
			'see <a href="https://example.com/a_b_c_d">https://example.com/a_b_c_d</a> now',
		],
		["https://example.com/*a*.", '<a href="https://example.com/*a*">https://example.com/*a*</a>.'],
		["(https://example.com/a)", '(<a href="https://example.com/a">https://example.com/a</a>)'],
		[
			"https://en.wikipedia.org/wiki/A_(b)",
			'<a href="https://en.wikipedia.org/wiki/A_(b)">https://en.wikipedia.org/wiki/A_(b)</a>',
		],
		["**https://example.com**", '<b><a href="https://example.com">https://example.com</a></b>'],
		["<https://example.com/a_b>", '<a href="https://example.com/a_b">https://example.com/a_b</a>'],
		["https://example.com <:up:1>", '<a href="https://example.com">https://example.com</a> {<:up:1>}'],
	])("links the address in %j", (message, expected) => {
		expect(rendered(message)).toBe(expected);
	});

	it.each(["ftp://example.com", "<mailto:a@example.com>", "https://", "`https://example.com`", "<not a link>"])(
		"does not link %j",
		(message) => {
			expect(rendered(message)).not.toContain("<a ");
		},
	);

	it("links in a field value, and not in a title", () => {
		const message = "[text](https://example.com) https://example.org";

		expect(rendered(message, MESSAGE_FORMATS.fieldValue)).toBe(
			'<a href="https://example.com">text</a> <a href="https://example.org">https://example.org</a>',
		);
		expect(rendered(message, MESSAGE_FORMATS.title)).toBe(message);
		expect(rendered(message, MESSAGE_FORMATS.plain)).toBe(message);
	});
});

describe("isJumbo", () => {
	it.each([
		["👍", true],
		["<:up:1> 👍\n<a:party:2>", true],
		["👍".repeat(30), true],
		["👍".repeat(31), false],
		["👍 nice", false],
		["**👍**", false],
		["# 👍", false],
		["<@&1> 👍", false],
		["   ", false],
		["", false],
	])("is %j: %s", (message, expected) => {
		expect(isJumbo(tree(message))).toBe(expected);
	});
});
