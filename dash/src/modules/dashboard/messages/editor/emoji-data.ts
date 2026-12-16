import Cookies from "js-cookie";
import { useSyncExternalStore } from "react";
import { SKIN_TONE_MODIFIERS } from "@/modules/dashboard/messages/twemoji-file-name.ts";
import { EMOJI_SKIN_TONE_COOKIE } from "@/utils/constants.ts";

const NONE: EmojiData = { categories: [], emojis: [], names: new Map(), status: "idle" };

export const SKIN_TONES = [0, 1, 2, 3, 4, 5] as const;

let data = NONE;
let skinTone: SkinTone | undefined;
const listeners = new Set<() => void>();

// A chunk of its own, fetched once for every editor of the page: after a failure, the next call tries again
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
	return useSyncExternalStore(
		subscribe,
		() => data,
		() => NONE,
	);
}

export function useSkinTone() {
	return useSyncExternalStore<SkinTone>(subscribe, getSkinTone, () => 0);
}

export function setSkinTone(tone: SkinTone) {
	if (tone === 0) {
		Cookies.remove(EMOJI_SKIN_TONE_COOKIE);
	} else {
		Cookies.set(EMOJI_SKIN_TONE_COOKIE, String(tone), { expires: 365, sameSite: "strict", secure: true });
	}

	skinTone = tone;
	for (const listener of listeners) listener();
}

export function inSkinTone(emoji: StandardEmoji, tone: SkinTone) {
	const modifier = SKIN_TONE_MODIFIERS[tone - 1];
	const name = emoji.names[0] ?? emoji.emoji;

	return modifier && emoji.toned
		? { character: emoji.toned.replaceAll(SKIN_TONE_MODIFIERS[0], modifier), name: `${name}_tone${tone}` }
		: { character: emoji.emoji, name };
}

function getSkinTone(): SkinTone {
	if (skinTone === undefined) {
		const saved = Number(Cookies.get(EMOJI_SKIN_TONE_COOKIE));
		skinTone = SKIN_TONES.find((tone) => tone === saved) ?? 0;
	}

	return skinTone;
}

function set(next: EmojiData) {
	data = next;
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export type SkinTone = (typeof SKIN_TONES)[number];

export interface StandardEmoji {
	readonly emoji: string;
	readonly names: readonly string[];
	// With the lightest skin tone, when it has skin tones
	readonly toned?: string;
}

interface EmojiData {
	readonly categories: readonly { readonly emojis: readonly StandardEmoji[]; readonly name: string }[];
	readonly emojis: readonly StandardEmoji[];
	readonly names: ReadonlyMap<string, string>;
	readonly status: "failed" | "idle" | "loading" | "ready";
}
