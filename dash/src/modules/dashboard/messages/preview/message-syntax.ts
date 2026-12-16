import type { NodeListProps } from "@discord/markdown-react";
import { Syntax } from "@discord/markdown-wasm";
import type { MessageFormat } from "@/modules/dashboard/messages/message-format.ts";
import type { MarkdownMode } from "@/modules/dashboard/messages/message-markdown.ts";

export type MarkupFormat = MessageFormat & { readonly markdown: Exclude<MarkdownMode, "off"> };

const MAX_JUMBO_EMOJIS = 30;

const INLINE =
	Syntax.BOLD | Syntax.ITALIC | Syntax.UNDERLINE | Syntax.STRIKETHROUGH | Syntax.SPOILER | Syntax.CODE_SPANS;

const BLOCKS =
	Syntax.CODE_BLOCK |
	Syntax.HEADING |
	Syntax.LIST |
	Syntax.QUOTES |
	Syntax.SUBTEXT |
	Syntax.MASKED_LINK |
	Syntax.DETECTED_LINK |
	Syntax.AUTO_LINK |
	Syntax.CONTACT_LINK |
	Syntax.TIMESTAMP;

// The mentions the preview has names for: the bot's messages do not ping `@everyone`, which Discord then shows as text
const MENTIONS = Syntax.USER_MENTION | Syntax.ROLE_MENTION | Syntax.CHANNEL_MENTION;

// What Discord's parser is asked to find in a field
export function messageSyntax({ emojis, markdown, roles }: MarkupFormat): number {
	const blocks = markdown === "inline" ? 0 : markdown === "no-headings" ? BLOCKS & ~Syntax.HEADING : BLOCKS;

	return INLINE | blocks | (emojis ? Syntax.EMOJI : 0) | (roles ? MENTIONS : 0);
}

// Emojis are large in a message that is nothing else, up to 30 of them
export function isJumbo(blocks: NodeListProps["nodes"]): boolean {
	let emojis = 0;

	for (const block of blocks) {
		if (block.type === "empty") continue;
		if (block.type !== "paragraph") return false;

		for (const node of block.value) {
			if (node.type === "emoji") emojis++;
			else if (node.type !== "text" || (node.value as string).trim()) return false;
		}
	}

	return emojis > 0 && emojis <= MAX_JUMBO_EMOJIS;
}
