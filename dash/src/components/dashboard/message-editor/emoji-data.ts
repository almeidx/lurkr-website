import Cookies from "js-cookie";
import { useSyncExternalStore } from "react";
import { EMOJI_SKIN_TONE_COOKIE } from "@/utils/constants.ts";

const NONE: EmojiData = { categories: [], emojis: [], names: new Map(), status: "idle" };

// The first is the one the data has: an emoji in another tone is the same characters with that one replaced
const SKIN_TONE_MODIFIERS = ["\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"] as const;

export const SKIN_TONES = [0, 1, 2, 3, 4, 5] as const;

let data = NONE;
const listeners = new Set<() => void>();

// The standard emojis are a chunk of their own, fetched once for every editor of the page when one of them is about to
// need it: after a failure, the next call tries again
export function loadEmojiData() {
	if (data.status === "loading" || data.status === "ready") return;

	set({ ...NONE, status: "loading" });

	import("virtual:emoji-data").then(
		(module) => {
			const categories = module.default.map(([name, emojis]) => ({
				emojis: emojis.map(([emoji, names, toned]): StandardEmoji => ({ emoji, names: names.split(" "), toned })),
				name,
			}));
			const emojis = categories.flatMap((category) => category.emojis);
			const names = new Map<string, string>();

			for (const emoji of emojis) {
				for (const tone of emoji.toned ? SKIN_TONES : [0 as const]) {
					const { character, name } = inSkinTone(emoji, tone);
					names.set(character, name);
				}
			}

			set({ categories, emojis, names, status: "ready" });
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
	// The name of each, by its characters, in every skin tone it has
	readonly names: ReadonlyMap<string, string>;
	readonly status: "failed" | "idle" | "loading" | "ready";
}
