import { base, emojiPresentation, flags, joinedSequences, modifierBases, textPresentation } from "virtual:twemoji";
import { twemojiFileName } from "@/utils/twemoji-file-name.ts";

// An emoji that is one character: with a skin tone, or an emoji by itself (unless a text selector follows it), or
// text by itself, as `©` and the digits are, with the selector that asks for the emoji
const CHARACTER = String.raw`(?:[${modifierBases}][\u{1F3FB}-\u{1F3FF}]|[${emojiPresentation}](?!\uFE0E)\uFE0F?|[${textPresentation}]\uFE0F)`;

// The flags of England, Scotland and Wales, which are a black flag and tag characters
const SUBDIVISION_FLAG = String.raw`\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}`;

// The source of a pattern, for the `u` flag, that matches each emoji of a text that Twemoji has an image of: a
// keycap, a flag, the emojis a zero-width joiner makes one of, or a single one. Built from the dataset the emoji
// picker is made of, and not from what the browser knows of Unicode, so that the server and every browser find the
// same ones.
export const EMOJI_PATTERN = String.raw`[#*0-9]\uFE0F\u20E3|${SUBDIVISION_FLAG}|${flags}|${joinedSequences}|${CHARACTER}`;

const emojis = new RegExp(EMOJI_PATTERN, "gu");

export function findEmojis(text: string): string[] {
	return text.match(emojis) ?? [];
}

export function twemojiUrl(emoji: string): string {
	return `${base}${twemojiFileName(emoji)}.svg`;
}
