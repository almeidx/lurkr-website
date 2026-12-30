import { createStore } from "@tanstack/react-store";
import Cookies from "js-cookie";
import { SKIN_TONE_MODIFIERS } from "@/modules/dashboard/messages/twemoji-file-name.ts";

const EMOJI_SKIN_TONE_COOKIE = "emoji-skin-tone";

export const SKIN_TONES = [0, 1, 2, 3, 4, 5] as const;

// Read it with `useSelector`, and select only what is shown: every editor of the page is mounted at once. It stays as the
// server has it until `loadEmojiData`, which is called before anything shows an emoji of it
export const emojiStore = createStore<EmojiState>({
	categories: [],
	emojis: [],
	names: new Map(),
	skinTone: 0,
	status: "idle",
});

// A chunk of its own, fetched once for every editor of the page: after a failure, the next call tries again
export function loadEmojiData() {
	const { skinTone, status } = emojiStore.state;
	if (status === "loading" || status === "ready") return;

	update({ skinTone: status === "idle" ? savedSkinTone() : skinTone, status: "loading" });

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

			update({ categories, emojis, names, status: "ready" });
		},
		() => update({ status: "failed" }),
	);
}

export function setSkinTone(tone: SkinTone) {
	if (tone === 0) {
		Cookies.remove(EMOJI_SKIN_TONE_COOKIE);
	} else {
		Cookies.set(EMOJI_SKIN_TONE_COOKIE, String(tone), { expires: 365, sameSite: "strict", secure: true });
	}

	update({ skinTone: tone });
}

export function inSkinTone(emoji: StandardEmoji, tone: SkinTone) {
	const modifier = SKIN_TONE_MODIFIERS[tone - 1];
	const name = emoji.names[0] ?? emoji.emoji;

	return modifier && emoji.toned
		? { character: emoji.toned.replaceAll(SKIN_TONE_MODIFIERS[0], modifier), name: `${name}_tone${tone}` }
		: { character: emoji.emoji, name };
}

function savedSkinTone(): SkinTone {
	const saved = Number(Cookies.get(EMOJI_SKIN_TONE_COOKIE));
	return SKIN_TONES.find((tone) => tone === saved) ?? 0;
}

function update(changes: Partial<EmojiState>) {
	emojiStore.setState((state) => ({ ...state, ...changes }));
}

export type SkinTone = (typeof SKIN_TONES)[number];

export interface StandardEmoji {
	readonly emoji: string;
	readonly names: readonly string[];
	// With the lightest skin tone, when it has skin tones
	readonly toned?: string;
}

interface EmojiState {
	readonly categories: readonly { readonly emojis: readonly StandardEmoji[]; readonly name: string }[];
	readonly emojis: readonly StandardEmoji[];
	readonly names: ReadonlyMap<string, string>;
	readonly skinTone: SkinTone;
	readonly status: "failed" | "idle" | "loading" | "ready";
}
