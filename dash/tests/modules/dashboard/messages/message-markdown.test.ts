import { describe, expect, it } from "vitest";
import {
	type MarkdownMode,
	MarkdownStyle,
	markdownStyles,
	messagePieces,
} from "../../../../src/modules/dashboard/messages/message-markdown.ts";
import { parseMessage, tokenCode } from "../../../../src/modules/dashboard/messages/message-tokens.ts";

const names = Object.entries(MarkdownStyle).toSorted(([, a], [, b]) => a - b);

// Each styled run as `text:style+style`, in order: unstyled text is left out
function styled(text: string, mode?: MarkdownMode) {
	const styles = markdownStyles(text, mode);
	const runs: string[] = [];
	let start = 0;

	for (let index = 1; index <= text.length; index++) {
		if (index < text.length && styles[index] === styles[start]) continue;

		const style = styles[start] ?? 0;

		if (style) {
			runs.push(
				`${text.slice(start, index)}:${names
					.filter(([, flag]) => style & flag)
					.map(([name]) => name)
					.join("+")}`,
			);
		}

		start = index;
	}

	return runs;
}

describe("markdownStyles", () => {
	it.each([
		["**bold**", ["**:bold+marker", "bold:bold", "**:bold+marker"]],
		["*italic*", ["*:italic+marker", "italic:italic", "*:italic+marker"]],
		["_italic_", ["_:italic+marker", "italic:italic", "_:italic+marker"]],
		["__under__", ["__:underline+marker", "under:underline", "__:underline+marker"]],
		["~~gone~~", ["~~:strikethrough+marker", "gone:strikethrough", "~~:strikethrough+marker"]],
		["`code`", ["`:code+marker", "code:code", "`:code+marker"]],
		["``a ` b``", ["``:code+marker", "a ` b:code", "``:code+marker"]],
		["||secret||", ["||:spoiler+marker", "secret:spoiler", "||:spoiler+marker"]],
	])("styles %j and keeps its markers", (text, ranges) => {
		expect(styled(text)).toEqual(ranges);
	});

	it("leaves the text around a styled span alone", () => {
		expect(styled("say **hi** now")).toEqual(["**:bold+marker", "hi:bold", "**:bold+marker"]);
		expect([...markdownStyles("say **hi** now")].slice(3, 7)).toEqual([
			0,
			MarkdownStyle.bold | MarkdownStyle.marker,
			MarkdownStyle.bold | MarkdownStyle.marker,
			MarkdownStyle.bold,
		]);
	});

	it("combines the styles that are nested", () => {
		expect(styled("***both***")).toEqual([
			"*:italic+marker",
			"**:bold+italic+marker",
			"both:bold+italic",
			"**:bold+italic+marker",
			"*:italic+marker",
		]);
		expect(styled("__**x**__")).toEqual([
			"__:underline+marker",
			"**:bold+underline+marker",
			"x:bold+underline",
			"**:bold+underline+marker",
			"__:underline+marker",
		]);
		expect(styled("**a _b_ ~~c~~**")).toEqual([
			"**:bold+marker",
			"a :bold",
			"_:bold+italic+marker",
			"b:bold+italic",
			"_:bold+italic+marker",
			" :bold",
			"~~:bold+strikethrough+marker",
			"c:bold+strikethrough",
			"~~:bold+strikethrough+marker",
			"**:bold+marker",
		]);
	});

	it("lets a style run over line breaks", () => {
		expect(styled("**a\nb**")).toEqual(["**:bold+marker", "a\nb:bold", "**:bold+marker"]);
		expect(styled("||a\n\nb||")).toEqual(["||:spoiler+marker", "a\n\nb:spoiler", "||:spoiler+marker"]);
	});

	it.each([
		// Not closed
		"**bold",
		"bold**",
		"*italic",
		"__under",
		"~~gone",
		"`code",
		"||secret",
		// The empty pairs the shortcuts insert
		"****",
		"**",
		"____",
		// Escaped
		String.raw`\*not italic\*`,
		String.raw`\*\*not bold\*\*`,
		String.raw`\_not italic\_`,
		String.raw`\`not code\``,
		String.raw`\|\|not a spoiler\|\|`,
		String.raw`\# not a heading`,
		// An underscore inside a word, and an asterisk before a space
		"snake_case_name",
		"a_b_c and file_name_v2",
		// One that ends a word opens nothing either, whatever follows the one after it
		"foo_bar_ baz",
		"foo_bar_",
		"a1_b_ c_d_",
		"2 * 3 * 4",
		"* not italic*",
		// Not at the start of a line, or without the space
		"a # not a heading",
		"#not a heading",
		"#### not a heading",
		"a -# not subtext",
		"-#not subtext",
		"a > not a quote",
		">not a quote",
		// Left plain on purpose
		"- a list item",
		"1. a list item",
		"[a link](https://example.com)",
		"<t:1700000000:R>",
		"https://example.com/a_b_c",
		"plain text",
		"",
	])("leaves %j unstyled", (text) => {
		expect(styled(text)).toEqual([]);
	});

	it.each([
		["_bar_ baz", ["_:italic+marker", "bar:italic", "_:italic+marker"]],
		["foo _bar_ baz", ["_:italic+marker", "bar:italic", "_:italic+marker"]],
		["(_bar_)", ["_:italic+marker", "bar:italic", "_:italic+marker"]],
		["foo\n_bar_", ["_:italic+marker", "bar:italic", "_:italic+marker"]],
		[
			"**_bar_**",
			["**:bold+marker", "_:bold+italic+marker", "bar:bold+italic", "_:bold+italic+marker", "**:bold+marker"],
		],
		// Underline has no such rule
		["foo__bar__", ["__:underline+marker", "bar:underline", "__:underline+marker"]],
	])("opens an italic with an underscore that no word runs into, as in %j", (text, ranges) => {
		expect(styled(text)).toEqual(ranges);
	});

	it("styles the three headings and subtext, with the space they need", () => {
		expect(styled("# One")).toEqual(["# :heading1+marker", "One:heading1"]);
		expect(styled("## Two")).toEqual(["## :heading2+marker", "Two:heading2"]);
		expect(styled("### Three")).toEqual(["### :heading3+marker", "Three:heading3"]);
		expect(styled("-# small")).toEqual(["-# :subtext+marker", "small:subtext"]);
		expect(styled("# Closed ##")).toEqual(["# :heading1+marker", "Closed :heading1", "##:heading1+marker"]);
	});

	it("styles a heading on any line, and what is inside it", () => {
		expect(styled("intro\n## A *b*\noutro")).toEqual([
			"## :heading2+marker",
			"A :heading2",
			"*:italic+heading2+marker",
			"b:italic+heading2",
			"*:italic+heading2+marker",
		]);
	});

	it("quotes a line, or the rest of the message", () => {
		expect(styled("> quoted **b**\nnot quoted")).toEqual([
			"> :marker+quotePrefix",
			"**:bold+marker",
			"b:bold",
			"**:bold+marker",
		]);
		expect(styled("> a\n> b\nc")).toEqual(["> :marker+quotePrefix", "> :marker+quotePrefix"]);
		expect(styled("a\n>>> b\n> c")).toEqual([">>> :marker+quotePrefix", "> :marker+quotePrefix"]);
		expect(styled("> # Title")).toEqual(["> :marker+quotePrefix", "# :heading1+marker", "Title:heading1"]);
	});

	it("styles nothing inside code", () => {
		expect(styled("`**a** _b_`")).toEqual(["`:code+marker", "**a** _b_:code", "`:code+marker"]);
		expect(styled("```js\nconst a = **b**;\n# c\n```")).toEqual([
			"```js\n:codeBlock+marker",
			"const a = **b**;\n# c\n:codeBlock",
			"```:codeBlock+marker",
		]);
		expect(styled("before ```one line``` after")).toEqual([
			"```:codeBlock+marker",
			"one line:codeBlock",
			"```:codeBlock+marker",
		]);
		expect(styled("```\nnot closed **b**")).toEqual(["**:bold+marker", "b:bold", "**:bold+marker"]);
	});

	it("leaves out what starts a line, and code blocks, in an embed's title", () => {
		expect(styled("# **Title**", "inline")).toEqual(["**:bold+marker", "Title:bold", "**:bold+marker"]);
		expect(styled("> quote", "inline")).toEqual([]);
		expect(styled("-# small", "inline")).toEqual([]);
		expect(styled("```code```", "inline")).toEqual(["```:code+marker", "code:code", "```:code+marker"]);
	});

	it("shows a heading as it is written in the value of an embed's field, and styles the rest", () => {
		expect(styled("# Title", "no-headings")).toEqual([]);
		expect(styled("## **Title**", "no-headings")).toEqual(["**:bold+marker", "Title:bold", "**:bold+marker"]);
		expect(styled("-# small", "no-headings")).toEqual(["-# :subtext+marker", "small:subtext"]);
		expect(styled("> quote", "no-headings")).toEqual(["> :marker+quotePrefix"]);
		expect(styled("> # Title", "no-headings")).toEqual(["> :marker+quotePrefix"]);
		expect(styled("```\ncode\n```", "no-headings")).toEqual([
			"```:codeBlock+marker",
			"\ncode\n:codeBlock",
			"```:codeBlock+marker",
		]);
	});

	it("styles nothing when it is off", () => {
		expect(styled("**bold** `code`\n# Title", "off")).toEqual([]);
	});

	it.each([
		// As many backticks close the code as open it: when no run is as long, fewer of them open it
		["``a`b``", ["``:code+marker", "a`b:code", "``:code+marker"]],
		["`a``b`", ["`:code+marker", "a``b:code", "`:code+marker"]],
		["```a``", ["``:code+marker", "`a:code", "``:code+marker"]],
		["````a``", ["``:code+marker", "``a:code", "``:code+marker"]],
		["``` `a`", ["`:code+marker", "`` :code", "`:code+marker"]],
		["```a`` b`", ["``:code+marker", "`a:code", "``:code+marker"]],
		["`` ` ``", ["``:code+marker", " ` :code", "``:code+marker"]],
		["```` a", []],
	])("finds the inline code of %j", (text, expected) => {
		expect(styled(text, "inline")).toEqual(expected);
	});

	it.each([
		// The hashes and the white space that end a heading are not its text
		["# a ## ", ["# :heading1+marker", "a :heading1", "## :heading1+marker"]],
		["## a #b ##\t", ["## :heading2+marker", "a #b :heading2", "##\t:heading2+marker"]],
		// Text that would start with a hash, or be empty, starts at the white space before it
		["#  #a ##", ["# :heading1+marker", " #a :heading1", "##:heading1+marker"]],
		["#  ##  ", ["# :heading1+marker", " :heading1", "##  :heading1+marker"]],
		["#  ", ["# :heading1+marker", " :heading1"]],
		["# #a", []],
		["# ", []],
		["-#  -#x ", ["-# :subtext+marker", " -#x:subtext", " :subtext+marker"]],
		["-# -#x", []],
		["-#  ", ["-# :subtext+marker", " :subtext"]],
	])("finds the heading or the subtext of %j", (text, expected) => {
		expect(styled(text)).toEqual(expected);
	});

	it("ends a code block at its fence, whatever line breaks are before it", () => {
		expect(styled("```js\ncode\n\n```")).toEqual([
			"```js\n:codeBlock+marker",
			"code\n\n:codeBlock",
			"```:codeBlock+marker",
		]);
	});

	// A message is parsed at each key: none of these may take the time of looking at it again from each character
	it.each([
		["inline", "`".repeat(4096), 0],
		["inline", `${"`".repeat(2095)}a${"`".repeat(2000)}`, 3],
		["inline", `${"`".repeat(2000)}a${"`".repeat(2095)}`, 0],
		["inline", `a${"`".repeat(4095)}`, 0],
		["full", "`".repeat(4096), 1171],
		["full", `# a${"#".repeat(4092)}b`, 2],
		["full", `-# a${" ".repeat(4091)}b`, 2],
		["full", `\`\`\`a${"\n".repeat(4092)}`, 0],
		["full", "*".repeat(4096), 3],
		["full", "_".repeat(4096), 3],
		["full", "*_~|`# > ".repeat(456).slice(0, 4096), 909],
	] as const)("parses, as %s, text that is long and all markers", (mode, text, ranges) => {
		expect(text).toHaveLength(4096);
		expect(mode === "full" ? styled(text) : styled(text, mode)).toHaveLength(ranges);
	});

	it("parses text that is nested deeper than calls can be", () => {
		expect(styled("*".repeat(20_000))).toHaveLength(3);
	});
});

describe("the sections of the bot's templates", () => {
	it("styles what a section holds, and nothing of what opens and closes it", () => {
		expect(styled("{#level.10}# ten **x**{/level.10}\n{^level.10}_y_{/level.10}{!a_b_c}")).toEqual([
			"**:bold+marker",
			"x:bold",
			"**:bold+marker",
			"_:italic+marker",
			"y:italic",
			"_:italic+marker",
		]);
	});
});

describe("messagePieces", () => {
	const placeholders = new Set(["{user}", "{level}"]);
	const pieces = (message: string, mode?: MarkdownMode) => messagePieces(parseMessage(message, placeholders), mode);
	const text = (text: string, styles = 0) => ({ styles, text, type: "text" });
	const bold = MarkdownStyle.bold;
	const marker = MarkdownStyle.marker;

	it("cuts the text where its style changes, at line breaks and at tokens", () => {
		expect(pieces("a **b**\n{user} c")).toEqual([
			text("a "),
			text("**", bold | marker),
			text("b", bold),
			text("**", bold | marker),
			{ type: "break" },
			{ token: { name: "{user}", type: "placeholder" }, type: "token" },
			text(" c"),
		]);
	});

	it("shows a mention or an emoji that is in code as its code, and a placeholder as what the bot replaces", () => {
		const code = MarkdownStyle.code;
		const block = MarkdownStyle.codeBlock;
		const role = { token: { id: "1", type: "role" }, type: "token" };

		expect(pieces("<@&1> `<@&1> {user} <:up:2> 👍` <@&1>")).toEqual([
			role,
			text(" "),
			text("`", code | marker),
			text("<@&1>", code),
			text(" ", code),
			{ token: { name: "{user}", type: "placeholder" }, type: "token" },
			text(" ", code),
			text("<:up:2>", code),
			text(" ", code),
			text("👍", code),
			text("`", code | marker),
			text(" "),
			role,
		]);
		expect(pieces("```\n<a:up:2>{level}\n```")).toEqual([
			text("```", block | marker),
			{ type: "break" },
			text("<a:up:2>", block),
			{ token: { name: "{level}", type: "placeholder" }, type: "token" },
			{ type: "break" },
			text("```", block | marker),
		]);
		// Backticks that close nothing are no code
		expect(pieces("`<@&1>")).toEqual([text("`"), role]);
		// Nor are any where the field has no Markdown
		expect(pieces("`<@&1>`", "off")).toEqual([text("`"), role, text("`")]);
	});

	it("carries a style over the tokens inside it", () => {
		expect(pieces("**a {user}<@&1> b**")).toEqual([
			text("**", bold | marker),
			text("a ", bold),
			{ token: { name: "{user}", type: "placeholder" }, type: "token" },
			{ token: { id: "1", type: "role" }, type: "token" },
			text(" b", bold),
			text("**", bold | marker),
		]);
	});

	it("does not read the inside of a token as markdown", () => {
		expect(pieces("_a <:_b_:1> c")).toEqual([
			text("_a "),
			{ token: { animated: false, id: "1", name: "_b_", type: "emoji" }, type: "token" },
			text(" c"),
		]);
	});

	it("puts every line break in a piece of its own", () => {
		expect(pieces("\n\na\n")).toEqual([{ type: "break" }, { type: "break" }, text("a"), { type: "break" }]);
		expect(pieces("**a\nb**")).toEqual([
			text("**", bold | marker),
			text("a", bold),
			{ type: "break" },
			text("b", bold),
			text("**", bold | marker),
		]);
	});

	it.each([
		"",
		"plain",
		"**a** *b* __c__ ~~d~~ `e` ||f||",
		"# T\n-# s\n> q\n```js\nx\n```\n",
		"<:up:1> **{user}** <@&2>\n\n*{level}*",
		"\r\n**a\r\nb**",
	])("keeps the text of %j as it is, whatever the mode", (message) => {
		for (const mode of ["full", "no-headings", "inline", "off"] as const) {
			const rebuilt = pieces(message, mode)
				.map((piece) => (piece.type === "text" ? piece.text : piece.type === "break" ? "\n" : tokenCode(piece.token)))
				.join("");

			expect(rebuilt).toBe(message);
		}
	});

	it("styles nothing when it is off", () => {
		expect(pieces("**a**", "off")).toEqual([text("**a**")]);
	});
});
