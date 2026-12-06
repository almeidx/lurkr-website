export const ZERO_WIDTH_JOINER = "\u200D";
export const EMOJI_VARIATION_SELECTOR = "\uFE0F";
export const SKIN_TONE_MODIFIERS = ["\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"] as const;
export const EYE_IN_SPEECH_BUBBLE = "\u{1F441}\u200D\u{1F5E8}";

// Twemoji names an image without the variation selectors, unless the emoji is joined by zero-width joiners: the eye
// in a speech bubble is the one joined sequence it names without them
export function twemojiFileName(emoji: string): string {
	const unselected = emoji.replaceAll(EMOJI_VARIATION_SELECTOR, "");
	const named = emoji.includes(ZERO_WIDTH_JOINER) && unselected !== EYE_IN_SPEECH_BUBBLE ? emoji : unselected;

	return Array.from(named, (character) => character.codePointAt(0)?.toString(16)).join("-");
}
