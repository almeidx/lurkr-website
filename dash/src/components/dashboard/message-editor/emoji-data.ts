import Cookies from "js-cookie";
import { useSyncExternalStore } from "react";
import type { DatasetEmoji } from "virtual:emoji-data";
import { EMOJI_SKIN_TONE_COOKIE } from "@/utils/constants.ts";

const NONE: EmojiData = { categories: [], emojis: [], status: "idle" };

// The first is the one the data has: an emoji in another tone is the same characters with that one replaced
const SKIN_TONE_MODIFIERS = ["\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"] as const;

export const SKIN_TONES = [0, 1, 2, 3, 4, 5] as const;

// In pixels, of the emoji drawn to see whether the device has it
const PROBE_SIZE = 16;

let data = NONE;
const listeners = new Set<() => void>();

// The standard emojis are a chunk of their own, fetched once for every editor of the page when one of them is about to
// need it: after a failure, the next call tries again
export function loadEmojiData() {
	if (data.status === "loading" || data.status === "ready") return;

	set({ ...NONE, status: "loading" });

	import("virtual:emoji-data").then(
		(module) => {
			const missing = findMissingVersions(module.default.flatMap(([, emojis]) => emojis));
			const categories = module.default.map(([name, emojis]) => ({
				emojis: emojis.flatMap(([emoji, names, toned, version]) =>
					version !== undefined && missing.has(version)
						? []
						: [{ emoji, names: names.split(" "), toned: toned || undefined }],
				),
				name,
			}));

			set({ categories, emojis: categories.flatMap((category) => category.emojis), status: "ready" });
		},
		() => set({ ...NONE, status: "failed" }),
	);
}

export function useEmojiData() {
	return useSyncExternalStore(subscribe, getData, getServerData);
}

// The tone Discord's picker also remembers, for every emoji that has one
export function useSkinTone() {
	return useSyncExternalStore(subscribe, readSkinTone, getServerSkinTone);
}

export function setSkinTone(tone: SkinTone) {
	if (tone === 0) {
		Cookies.remove(EMOJI_SKIN_TONE_COOKIE);
	} else {
		Cookies.set(EMOJI_SKIN_TONE_COOKIE, String(tone), { expires: 365, sameSite: "strict", secure: true });
	}

	for (const listener of listeners) listener();
}

// The character and the name of an emoji in a skin tone, which are its own when it has none
export function inSkinTone(emoji: StandardEmoji, tone: SkinTone): TonedEmoji {
	const modifier = SKIN_TONE_MODIFIERS[tone - 1];
	const name = emoji.names[0] ?? emoji.emoji;

	return modifier && emoji.toned
		? { character: emoji.toned.replaceAll(SKIN_TONE_MODIFIERS[0], modifier), name: `${name}_tone${tone}` }
		: { character: emoji.emoji, name };
}

// The versions of Emoji, among the recent ones the data marks, that the fonts of this device do not have. One emoji
// of each is drawn: a font draws an emoji in its own colours and a missing one, as a box, in the colour asked for,
// and it draws a sequence it does not have as the emojis it is made of, side by side.
function findMissingVersions(emojis: readonly DatasetEmoji[]): Set<number> {
	const missing = new Set<number>();
	const canvas = document.createElement("canvas");
	canvas.width = PROBE_SIZE * 4;
	canvas.height = PROBE_SIZE * 2;

	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) return missing;

	context.font = `${PROBE_SIZE}px ${getComputedStyle(document.body).fontFamily}`;
	context.textBaseline = "top";
	context.fillStyle = "#f00";

	const isDrawn = (emoji: string) => {
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.fillText(emoji, 0, 0);

		const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;

		for (let index = 0; index < pixels.length; index += 4) {
			if (pixels[index + 3] && (pixels[index + 1] || pixels[index + 2])) {
				return context.measureText(emoji).width < PROBE_SIZE * 1.5;
			}
		}

		return false;
	};

	// A browser that does not let a page read what it drew, against fingerprinting, tells nothing: every emoji stays
	if (!isDrawn("😀")) return missing;

	const probed = new Set<number>();

	for (const emoji of emojis) {
		const version = emoji[3];
		if (version === undefined || probed.has(version)) continue;

		probed.add(version);
		if (!isDrawn(emoji[0])) missing.add(version);
	}

	return missing;
}

function readSkinTone(): SkinTone {
	const saved = Number(Cookies.get(EMOJI_SKIN_TONE_COOKIE));
	return SKIN_TONES.find((tone) => tone === saved) ?? 0;
}

function getServerSkinTone(): SkinTone {
	return 0;
}

function set(next: EmojiData) {
	data = next;
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

function getData() {
	return data;
}

function getServerData() {
	return NONE;
}

export type SkinTone = (typeof SKIN_TONES)[number];

export interface StandardEmoji {
	readonly emoji: string;
	// The first is the one Discord shows, the others it also knows the emoji by
	readonly names: readonly string[];
	// With the lightest skin tone, when it has skin tones
	readonly toned?: string;
}

export interface TonedEmoji {
	readonly character: string;
	readonly name: string;
}

export interface EmojiData {
	readonly categories: readonly { readonly emojis: readonly StandardEmoji[]; readonly name: string }[];
	readonly emojis: readonly StandardEmoji[];
	readonly status: "failed" | "idle" | "loading" | "ready";
}
