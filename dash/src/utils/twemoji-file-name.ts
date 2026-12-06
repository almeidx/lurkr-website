const ZERO_WIDTH_JOINER = "\u200D";
const EMOJI_VARIATION_SELECTOR = "\uFE0F";
// Without its selectors
export const EYE_IN_SPEECH_BUBBLE = "\u{1F441}\u200D\u{1F5E8}";

// What Twemoji calls the image of an emoji: its code points, without the selectors that only ask for an emoji to be
// drawn as one. A sequence joined by zero-width joiners keeps its selectors, all but the eye in a speech bubble.
export function twemojiFileName(emoji: string): string {
	const unselected = emoji.replaceAll(EMOJI_VARIATION_SELECTOR, "");
	const named = emoji.includes(ZERO_WIDTH_JOINER) && unselected !== EYE_IN_SPEECH_BUBBLE ? emoji : unselected;

	return Array.from(named, (character) => character.codePointAt(0)?.toString(16)).join("-");
}
