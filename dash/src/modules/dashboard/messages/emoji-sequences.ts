import { base, emojiPresentation, flags, joinedSequences, modifierBases, textPresentation } from "virtual:twemoji";
import { twemojiFileName } from "@/modules/dashboard/messages/twemoji-file-name.ts";

// With a skin tone, or an emoji by itself unless a text selector follows, or text by itself with the emoji selector
const CHARACTER = String.raw`(?:[${modifierBases}][\u{1F3FB}-\u{1F3FF}]|[${emojiPresentation}](?!\uFE0E)\uFE0F?|[${textPresentation}]\uFE0F)`;

// The flags of England, Scotland and Wales, which are a black flag and tag characters
const SUBDIVISION_FLAG = String.raw`\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}`;

// For the `u` flag. Built from the dataset, and not from what the browser knows of Unicode, so that the server and
// every browser find the same emojis: the ones Twemoji has an image of.
export const EMOJI_PATTERN = String.raw`[#*0-9]\uFE0F\u20E3|${SUBDIVISION_FLAG}|${flags}|${joinedSequences}|${CHARACTER}`;

export function twemojiUrl(emoji: string): string {
	return `${base}${twemojiFileName(emoji)}.svg`;
}
