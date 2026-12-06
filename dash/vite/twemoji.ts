import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Plugin } from "vite";
import { EYE_IN_SPEECH_BUBBLE } from "../src/utils/twemoji-file-name.ts";

const MODULE_ID = "virtual:twemoji";
const RESOLVED_ID = `\0${MODULE_ID}`;

// Discord's own build of Twemoji, whose images are the ones its client draws: jsDelivr has them as npm does
const VERSION = "17.0.3";
const base = `https://cdn.jsdelivr.net/npm/@discordapp/twemoji@${VERSION}/dist/svg/`;

// The newest version of Emoji that build draws: it has an image for every emoji of the dataset up to it
export const NEWEST_EMOJI_VERSION = 17;

const JOINER = "\u200D";
const SELECTOR = "\uFE0F";
const SELECTOR_PATTERN = String.raw`\uFE0F`;

// The emojis are drawn with Twemoji, the images Discord draws them with, which a browser gets from jsDelivr. This
// module is where they are, and what it takes to find an emoji in a text.
export function twemoji(): Plugin {
	return {
		load(id) {
			return id === RESOLVED_ID
				? Object.entries({ base, ...emojiPatterns() })
						.map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
						.join("\n")
				: undefined;
		},
		name: "twemoji",
		resolveId(id) {
			return id === MODULE_ID ? RESOLVED_ID : undefined;
		},
	};
}

// The parts of the pattern that finds an emoji, as the source of character classes and alternations: which
// characters are drawn as an emoji by themselves, which only before a variation selector, which take a skin tone,
// which pairs of regional indicators are a flag, and which emojis a zero-width joiner makes one of. They come from
// the dataset the emoji picker is made of, up to the version that has images.
function emojiPatterns() {
	const emojiPresentation: number[] = [];
	const textPresentation: number[] = [];
	const modifierBases = new Set<number>();
	const flags = new Map<number, number[]>();
	const joined = new Map<string, JoinedSequence>();

	for (const { emoji, type } of drawnEmojis()) {
		if (emoji.includes(JOINER)) {
			// The same emojis joined, in each skin tone and with or without their selectors, are one entry
			const elements = emoji.split(JOINER);
			const characters = elements.map((element) => String.fromCodePoint(element.codePointAt(0) ?? 0));
			const sequence = joined.get(characters.join(JOINER)) ?? { characters, variants: [] };

			sequence.variants.push(elements.map((element, index) => element.slice(characters[index]?.length)));
			joined.set(characters.join(JOINER), sequence);
			continue;
		}

		const [first, second, ...rest] = Array.from(emoji.replaceAll(SELECTOR, ""), (character) =>
			character.codePointAt(0),
		);
		if (first === undefined || rest.length > 0) continue;

		if (second === undefined) {
			(type === 1 ? emojiPresentation : textPresentation).push(first);
		} else if (isSkinTone(second)) {
			modifierBases.add(first);
		} else if (isRegional(first) && isRegional(second)) {
			flags.set(first, [...(flags.get(first) ?? []), second]);
		}
	}

	// Twemoji names the eye in a speech bubble without its selectors: written with any of them, it is that image
	joined.get(EYE_IN_SPEECH_BUBBLE)?.variants.push(["", ""], [SELECTOR, ""], ["", SELECTOR]);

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

// The emojis that have an image, each with the ones it is in a skin tone
function drawnEmojis() {
	const emojis = JSON.parse(
		readFileSync(createRequire(import.meta.url).resolve("emojibase-data/en/data.json"), "utf8"),
	) as DatasetEmoji[];

	return emojis
		.flatMap((emoji) => [emoji, ...(emoji.skins ?? [])])
		.filter((emoji) => emoji.version <= NEWEST_EMOJI_VERSION);
}

// What matches a joined sequence from one of its emojis on, in the variants there are of it and no other: a skin
// tone on one person of two and not on the other is no emoji, and has no image
function joinedPattern(characters: readonly string[], variants: readonly (readonly string[])[], index: number): string {
	const character = characters[index];
	if (character === undefined) return "";

	// What can follow the emoji, by what the rest of the sequence then is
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
	const [alternative = ""] = alternatives;

	return `${index > 0 ? String.raw`\u200D` : ""}${escape(character.codePointAt(0) ?? 0)}${alternatives.length > 1 ? `(?:${alternatives.join("|")})` : alternative}`;
}

// What follows an emoji of a joined sequence: a skin tone, the selector, or nothing
function suffixPattern(suffixes: readonly string[]) {
	const tones = suffixes.filter((suffix) => suffix !== "" && suffix !== SELECTOR);
	const choices = [
		...(tones.length > 0 ? [`[${characterClass(tones.map((tone) => tone.codePointAt(0) ?? 0))}]`] : []),
		...(suffixes.includes(SELECTOR) ? [SELECTOR_PATTERN] : []),
	];
	const [choice = ""] = choices;

	return `${choices.length > 1 ? `(?:${choices.join("|")})` : choice}${choices.length > 0 && suffixes.includes("") ? "?" : ""}`;
}

function isSkinTone(codePoint: number) {
	return codePoint >= 0x1_f3_fb && codePoint <= 0x1_f3_ff;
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

interface DatasetEmoji {
	readonly emoji: string;
	readonly skins?: readonly DatasetEmoji[];
	// 0 when it is drawn as text unless a variation selector follows it, 1 when it is drawn as an emoji
	readonly type: number;
	// The version of Emoji it came with
	readonly version: number;
}

interface JoinedSequence {
	// The emojis that are joined, without what follows each
	readonly characters: readonly string[];
	// For each way the sequence is written, what follows each of its emojis: a skin tone, the selector, or nothing
	readonly variants: string[][];
}
