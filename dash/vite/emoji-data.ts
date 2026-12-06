import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Plugin } from "vite";
import { twemojiFileName } from "../src/utils/twemoji-file-name.ts";
import { twemojiFiles } from "./twemoji.ts";

const MODULE_ID = "virtual:emoji-data";
const RESOLVED_ID = `\0${MODULE_ID}`;

// The groups of the dataset as Discord's picker has them: in its order, under its names, smileys and people as one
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

const LIGHTEST_SKIN_TONE = "\u{1F3FB}";
const SKIN_TONES = [LIGHTEST_SKIN_TONE, "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];

// The dataset is 160 kB compressed, most of it what the emoji picker has no use for. This module is, for each emoji
// that Twemoji has an image of: the character, its names, and the character with the lightest skin tone when it has
// skin tones. It is an eighth of that.
export function emojiData(): Plugin {
	return {
		load(id) {
			if (id !== RESOLVED_ID) return;

			const emojis = read<DatasetEmoji[]>("emojibase-data/en/data.json");
			// JoyPixels' names are the ones Discord uses: an emoji it does not have yet keeps the dataset's
			const shortcodes = [
				read<Shortcodes>("emojibase-data/en/shortcodes/joypixels.json"),
				read<Shortcodes>("emojibase-data/en/shortcodes/emojibase.json"),
			];
			const images = twemojiFiles();

			const categories = CATEGORIES.map(({ groups, name }) => [
				name,
				emojis.flatMap((emoji) => {
					const names = shortcodes.map((preset) => preset[emoji.hexcode]).find((names) => names !== undefined);

					if (
						emoji.group === undefined ||
						!groups.includes(emoji.group) ||
						names === undefined ||
						!images.has(twemojiFileName(emoji.emoji))
					) {
						return [];
					}

					const toned = tonedTemplate(emoji, images);
					return [[emoji.emoji, [names].flat().join(" "), ...(toned ? [toned] : [])]];
				}),
			]);

			return `export default JSON.parse(${JSON.stringify(JSON.stringify(categories))});`;
		},
		name: "emoji-data",
		resolveId(id) {
			return id === MODULE_ID ? RESOLVED_ID : undefined;
		},
	};
}

// The emoji with the lightest skin tone, when the other four are that one with its modifiers replaced: Discord has
// one tone for an emoji, also when it shows several people
function tonedTemplate(emoji: DatasetEmoji, images: ReadonlySet<string>) {
	const skins = emoji.skins?.filter((skin) => typeof skin.tone === "number") ?? [];
	const lightest = skins.find((skin) => skin.tone === 1)?.emoji;

	return lightest !== undefined &&
		skins.length === SKIN_TONES.length &&
		skins.every(
			(skin) =>
				typeof skin.tone === "number" &&
				skin.emoji === lightest.replaceAll(LIGHTEST_SKIN_TONE, SKIN_TONES[skin.tone - 1] ?? "") &&
				images.has(twemojiFileName(skin.emoji)),
		)
		? lightest
		: null;
}

function read<Data>(path: string): Data {
	return JSON.parse(readFileSync(createRequire(import.meta.url).resolve(path), "utf8")) as Data;
}

type Shortcodes = Record<string, string[] | string>;

interface DatasetEmoji {
	readonly emoji: string;
	readonly group?: number;
	readonly hexcode: string;
	readonly skins?: readonly { readonly emoji: string; readonly tone: number | readonly number[] }[];
}
