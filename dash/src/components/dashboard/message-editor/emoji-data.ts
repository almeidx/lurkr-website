import { useSyncExternalStore } from "react";

const NONE: EmojiData = { categories: [], emojis: [], status: "idle" };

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
				emojis: emojis.map(([emoji, ...names]) => ({ emoji, names })),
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

export interface StandardEmoji {
	readonly emoji: string;
	// The first is the one Discord shows, the others it also knows the emoji by
	readonly names: readonly string[];
}

export interface EmojiData {
	readonly categories: readonly { readonly emojis: readonly StandardEmoji[]; readonly name: string }[];
	readonly emojis: readonly StandardEmoji[];
	readonly status: "failed" | "idle" | "loading" | "ready";
}
