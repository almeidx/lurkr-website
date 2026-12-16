import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Plugin } from "vite";
import {
	EMOJI_VARIATION_SELECTOR,
	EYE_IN_SPEECH_BUBBLE,
	SKIN_TONE_MODIFIERS,
	ZERO_WIDTH_JOINER,
} from "../src/modules/dashboard/messages/twemoji-file-name.ts";

// Discord's own build of Twemoji, and the newest version of Emoji it has an image for every emoji of
const TWEMOJI_BASE = "https://cdn.jsdelivr.net/npm/@discordapp/twemoji@17.0.3/dist/svg/";
const NEWEST_EMOJI_VERSION = 17;

// Discord's picker: its order, its names, smileys and people as one
const CATEGORIES = [
	{ groups: [0, 1], name: "People" },
	{ groups: [3], name: "Nature" },
	{ groups: [4], name: "Food" },
	{ groups: [6], name: "Activities" },
	{ groups: [5], name: "Travel" },
	{ groups: [7], name: "Objects" },
	{ groups: [8], name: "Symbols" },
	{ groups: [9], name: "Flags" },
];

const MODULES = new Map([
	["virtual:emoji-data", () => `export default JSON.parse(${JSON.stringify(JSON.stringify(pickerCategories()))});`],
	[
		"virtual:twemoji",
		() =>
			Object.entries({ base: TWEMOJI_BASE, ...emojiPatterns() })
				.map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
				.join("\n"),
	],
]);

export function emoji(): Plugin {
	return {
		load(id) {
			return MODULES.get(id.slice(1))?.();
		},
		name: "emoji",
		resolveId(id) {
			return MODULES.has(id) ? `\0${id}` : undefined;
		},
	};
}

export function drawnEmojis() {
	return read<DatasetEmoji[]>("emojibase-data/en/data.json")
		.flatMap((emoji) => [emoji, ...(emoji.skins ?? [])])
		.filter((emoji) => emoji.version <= NEWEST_EMOJI_VERSION);
}

function pickerCategories() {
	const emojis = drawnEmojis();
	// JoyPixels' names are the ones Discord uses: an emoji it does not have yet keeps the dataset's
	const shortcodes = [
		read<Shortcodes>("emojibase-data/en/shortcodes/joypixels.json"),
		read<Shortcodes>("emojibase-data/en/shortcodes/emojibase.json"),
	];

	return CATEGORIES.map(({ groups, name }) => [
		name,
		emojis.flatMap((emoji) => {
			const names = shortcodes.map((preset) => preset[emoji.hexcode]).find((names) => names !== undefined);
			if (emoji.tone !== undefined || !groups.includes(emoji.group ?? -1) || names === undefined) return [];

			const toned = tonedTemplate(emoji);
			return [[emoji.emoji, [names].flat().join(" "), ...(toned ? [toned] : [])]];
		}),
	]);
}

// The emoji with the lightest skin tone, when the other four are that one with its modifiers replaced: Discord has
// one tone for an emoji, also when it shows several people
function tonedTemplate(emoji: DatasetEmoji) {
	const skins = emoji.skins?.filter((skin) => typeof skin.tone === "number") ?? [];
	const lightest = skins.find((skin) => skin.tone === 1)?.emoji;

	return lightest !== undefined &&
		skins.length === SKIN_TONE_MODIFIERS.length &&
		skins.every(
			(skin) =>
				typeof skin.tone === "number" &&
				skin.emoji === lightest.replaceAll(SKIN_TONE_MODIFIERS[0], SKIN_TONE_MODIFIERS[skin.tone - 1] ?? "") &&
				skin.version <= NEWEST_EMOJI_VERSION,
		)
		? lightest
		: null;
}

function emojiPatterns() {
	const emojiPresentation: number[] = [];
	const textPresentation: number[] = [];
	const modifierBases = new Set<number>();
	const flags = new Map<number, number[]>();
	const joined = new Map<string, JoinedSequence>();

	for (const { emoji, type } of drawnEmojis()) {
		if (emoji.includes(ZERO_WIDTH_JOINER)) {
			const elements = emoji.split(ZERO_WIDTH_JOINER);
			const characters = elements.map((element) => String.fromCodePoint(element.codePointAt(0) ?? 0));
			const sequence = joined.get(characters.join(ZERO_WIDTH_JOINER)) ?? { characters, variants: [] };

			sequence.variants.push(elements.map((element, index) => element.slice(characters[index]?.length)));
			joined.set(characters.join(ZERO_WIDTH_JOINER), sequence);
			continue;
		}

		const [first, second, ...rest] = Array.from(emoji.replaceAll(EMOJI_VARIATION_SELECTOR, ""), (character) =>
			character.codePointAt(0),
		);
		if (first === undefined || rest.length > 0) continue;

		if (second === undefined) {
			// `type` is 1 for what is drawn as an emoji without a variation selector
			(type === 1 ? emojiPresentation : textPresentation).push(first);
		} else if (SKIN_TONE_MODIFIERS.some((tone) => tone.codePointAt(0) === second)) {
			modifierBases.add(first);
		} else if (isRegional(first) && isRegional(second)) {
			flags.set(first, [...(flags.get(first) ?? []), second]);
		}
	}

	// Twemoji names the eye in a speech bubble without its selectors: written with any of them, it is that image
	joined
		.get(EYE_IN_SPEECH_BUBBLE)
		?.variants.push(["", ""], [EMOJI_VARIATION_SELECTOR, ""], ["", EMOJI_VARIATION_SELECTOR]);

	return {
		emojiPresentation: characterClass(emojiPresentation),
		flags: [...flags].map(([first, seconds]) => `${escape(first)}[${characterClass(seconds)}]`).join("|"),
		joinedSequences: [...joined.values()]
			// The longest first: a family of three is the start of a family of four
			.toSorted((a, b) => b.characters.length - a.characters.length)
			.map(({ characters, variants }) => joinedPattern(characters, variants, 0))
			.join("|"),
		modifierBases: characterClass([...modifierBases]),
		textPresentation: characterClass(textPresentation),
	};
}

// Only the variants there are: a skin tone on one person of two and not on the other is no emoji, and has no image
function joinedPattern(characters: readonly string[], variants: readonly (readonly string[])[], index: number): string {
	const character = characters[index];
	if (character === undefined) return "";

	const suffixes = new Map<string, string[]>();

	for (const suffix of new Set(variants.map((variant) => variant[index] ?? ""))) {
		const rest = joinedPattern(
			characters,
			variants.filter((variant) => (variant[index] ?? "") === suffix),
			index + 1,
		);
		suffixes.set(rest, [...(suffixes.get(rest) ?? []), suffix]);
	}

	const alternatives = [...suffixes].map(([rest, suffixes]) => `${suffixPattern(suffixes)}${rest}`);

	return `${index > 0 ? String.raw`\u200D` : ""}${escape(character.codePointAt(0) ?? 0)}${group(alternatives)}`;
}

function suffixPattern(suffixes: readonly string[]) {
	const tones = suffixes.filter((suffix) => suffix !== "" && suffix !== EMOJI_VARIATION_SELECTOR);
	const choices = [
		...(tones.length > 0 ? [`[${characterClass(tones.map((tone) => tone.codePointAt(0) ?? 0))}]`] : []),
		...(suffixes.includes(EMOJI_VARIATION_SELECTOR) ? [String.raw`\uFE0F`] : []),
	];

	return `${group(choices)}${choices.length > 0 && suffixes.includes("") ? "?" : ""}`;
}

function group(alternatives: readonly string[]) {
	return alternatives.length > 1 ? `(?:${alternatives.join("|")})` : (alternatives[0] ?? "");
}

function isRegional(codePoint: number) {
	return codePoint >= 0x1_f1_e6 && codePoint <= 0x1_f1_ff;
}

function characterClass(codePoints: readonly number[]) {
	const ranges: [first: number, last: number][] = [];

	for (const codePoint of codePoints.toSorted((a, b) => a - b)) {
		const range = ranges.at(-1);

		if (range && codePoint <= range[1] + 1) {
			range[1] = codePoint;
		} else {
			ranges.push([codePoint, codePoint]);
		}
	}

	return ranges.map(([first, last]) => (first === last ? escape(first) : `${escape(first)}-${escape(last)}`)).join("");
}

function escape(codePoint: number) {
	return `\\u{${codePoint.toString(16)}}`;
}

function read<Data>(path: string): Data {
	return JSON.parse(readFileSync(createRequire(import.meta.url).resolve(path), "utf8")) as Data;
}

type Shortcodes = Record<string, string[] | string>;

interface DatasetEmoji {
	readonly emoji: string;
	readonly group?: number;
	readonly hexcode: string;
	readonly skins?: readonly DatasetEmoji[];
	readonly tone?: number | readonly number[];
	readonly type: number;
	readonly version: number;
}

interface JoinedSequence {
	readonly characters: readonly string[];
	// For each way the sequence is written, what follows each of its emojis: a skin tone, the selector, or nothing
	readonly variants: string[][];
}
