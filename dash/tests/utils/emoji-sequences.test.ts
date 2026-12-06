import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { findEmojis, twemojiUrl } from "@/utils/emoji-sequences.ts";
import { twemojiFileName } from "@/utils/twemoji-file-name.ts";

const require = createRequire(import.meta.url);
const images = new Set(
	readdirSync(join(dirname(require.resolve("@discordapp/twemoji/package.json")), "dist/svg")).map((file) =>
		file.slice(0, -4),
	),
);
const dataset = (
	JSON.parse(readFileSync(require.resolve("emojibase-data/en/data.json"), "utf8")) as DatasetEmoji[]
).flatMap((emoji) => [emoji, ...(emoji.skins ?? [])]);

// The newest version of Emoji that Twemoji has the images of
const NEWEST_DRAWN_VERSION = 17;

describe("twemojiFileName", () => {
	it.each([
		["😀", "1f600"],
		["👍🏽", "1f44d-1f3fd"],
		["🇵🇹", "1f1f5-1f1f9"],
		["🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}", "1f3f4-e0067-e0062-e0073-e0063-e0074-e007f"],
		// Without the variation selector of an emoji that is one character
		["©\uFE0F", "a9"],
		["❤\uFE0F", "2764"],
		["☝\uFE0F", "261d"],
		["1\uFE0F\u20E3", "31-20e3"],
		["#\uFE0F\u20E3", "23-20e3"],
		// With it in a sequence that a zero-width joiner makes
		["🏃\u200D♀\uFE0F", "1f3c3-200d-2640-fe0f"],
		["🏳\uFE0F\u200D🌈", "1f3f3-fe0f-200d-1f308"],
		["❤\uFE0F\u200D🔥", "2764-fe0f-200d-1f525"],
		["👨\u200D👩\u200D👧\u200D👦", "1f468-200d-1f469-200d-1f467-200d-1f466"],
		["🧑🏻\u200D🤝\u200D🧑🏿", "1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3ff"],
		// The one such sequence Twemoji names without them, however many of them it is written with
		["👁\uFE0F\u200D🗨\uFE0F", "1f441-200d-1f5e8"],
		["👁\uFE0F\u200D🗨", "1f441-200d-1f5e8"],
		["👁\u200D🗨", "1f441-200d-1f5e8"],
	])("names the image of %s %s", (emoji, name) => {
		expect(twemojiFileName(emoji)).toBe(name);
		expect(images.has(name)).toBe(true);
	});

	it("names an image there is for every emoji up to the newest version Twemoji draws", () => {
		const missing = dataset
			.filter((emoji) => emoji.version <= NEWEST_DRAWN_VERSION && !images.has(twemojiFileName(emoji.emoji)))
			.map((emoji) => emoji.emoji);

		expect(missing).toEqual([]);
	});

	it("puts the name in the address of the image", () => {
		expect(twemojiUrl("👍🏽")).toMatch(
			/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/twemoji\/\d+\.\d+\.\d+\/svg\/1f44d-1f3fd\.svg$/,
		);
	});
});

describe("findEmojis", () => {
	it("finds every emoji up to the newest version Twemoji draws as one emoji", () => {
		const split = dataset
			.filter((emoji) => emoji.version <= NEWEST_DRAWN_VERSION)
			.filter((emoji) => findEmojis(emoji.emoji).join("|") !== emoji.emoji)
			.map((emoji) => `${emoji.emoji} -> ${findEmojis(emoji.emoji).join("|")}`);

		expect(split).toEqual([]);
	});

	it("finds each emoji of a text, and nothing of what is between them", () => {
		expect(findEmojis("gg 👍🏽! 🇵🇹🇧🇷 <3 👨\u200D👩\u200D👧\u200D👦😀😀 1\uFE0F\u20E3st")).toEqual([
			"👍🏽",
			"🇵🇹",
			"🇧🇷",
			"👨\u200D👩\u200D👧\u200D👦",
			"😀",
			"😀",
			"1\uFE0F\u20E3",
		]);
	});

	it.each([
		"plain text, with 1 # * 2",
		// Drawn as text unless the selector of an emoji follows
		"© ® ™ ↔ ▶ ☺ ❤ ✔ ☝ ♂",
		"0123456789#*",
		// A keycap without that selector, and the selector alone
		"1\u20E3",
		"\uFE0F \u200D \u20E3",
		// The selector that asks for text
		"©\uFE0E ❤\uFE0E",
		"😀\uFE0E",
		// Emoji 18, which Twemoji does not draw yet
		"\u{1FAEB} \u{1FA8C}",
	])("finds no emoji in %j", (text) => {
		expect(findEmojis(text)).toEqual([]);
	});

	it.each([
		["©\uFE0F", ["©\uFE0F"]],
		["™\uFE0F ❤\uFE0F", ["™\uFE0F", "❤\uFE0F"]],
		// A skin tone makes an emoji of a character that is text by itself
		["☝🏽", ["☝🏽"]],
		// A selector that changes nothing stays with its emoji
		["😀\uFE0F", ["😀\uFE0F"]],
		// A skin tone after an emoji that takes none is the swatch, an emoji of its own
		["😀🏽", ["😀", "🏽"]],
		// Regional indicators that are no flag are a letter each
		["🇦🇦", ["🇦", "🇦"]],
		["🇦🇵🇹", ["🇦", "🇵🇹"]],
		["🇵🇹🇦", ["🇵🇹", "🇦"]],
		// A black flag without the tags of a subdivision
		["🏴", ["🏴"]],
		// A joiner with no emoji after it joins nothing
		["👍\u200D", ["👍"]],
		["👨\u200Dx", ["👨"]],
		// What a joiner joins is one emoji only when Twemoji has an image of it
		["👍\u200D👍", ["👍", "👍"]],
		["👨\u200D👩\u200D👧\u200D👦\u200D👦", ["👨\u200D👩\u200D👧\u200D👦", "👦"]],
		// The eye in a speech bubble, with and without the selectors its characters are written with
		["👁\uFE0F\u200D🗨\uFE0F", ["👁\uFE0F\u200D🗨\uFE0F"]],
		["👁\u200D🗨", ["👁\u200D🗨"]],
		["👁\u200D🗨\uFE0F", ["👁\u200D🗨\uFE0F"]],
		// A person bouncing a ball, who is drawn with a skin tone or with the selector, takes one of the two
		["⛹🏽\u200D♀\uFE0F", ["⛹🏽\u200D♀\uFE0F"]],
		["⛹\uFE0F\u200D♀\uFE0F", ["⛹\uFE0F\u200D♀\uFE0F"]],
	])("finds in %j the emojis %j", (text, emojis) => {
		expect(findEmojis(text)).toEqual(emojis);
	});
});

interface DatasetEmoji {
	readonly emoji: string;
	readonly skins?: readonly DatasetEmoji[];
	readonly version: number;
}
