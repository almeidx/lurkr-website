import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Plugin } from "vite";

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

// The dataset is 120 kB compressed, most of it what the emoji picker has no use for: this module is each emoji with the
// names Discord knows it by, a sixth of that
export function emojiData(): Plugin {
	return {
		load(id) {
			if (id !== RESOLVED_ID) return;

			const emojis = read<CompactEmoji[]>("emojibase-data/en/compact.json");
			// JoyPixels' names are the ones Discord uses
			const shortcodes = read<Record<string, string[] | string>>("emojibase-data/en/shortcodes/joypixels.json");

			const categories = CATEGORIES.map(({ groups, name }) => [
				name,
				emojis.flatMap((emoji) => {
					const names = shortcodes[emoji.hexcode];
					// Without a name there is nothing to find an emoji by: those are the ones too new for Discord
					return emoji.group === undefined || !groups.includes(emoji.group) || !names
						? []
						: [[emoji.unicode, ...[names].flat()]];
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

function read<Data>(path: string): Data {
	return JSON.parse(readFileSync(createRequire(import.meta.url).resolve(path), "utf8")) as Data;
}

interface CompactEmoji {
	readonly group?: number;
	readonly hexcode: string;
	readonly unicode: string;
}
