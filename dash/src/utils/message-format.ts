import type { MarkdownMode } from "@/utils/message-markdown.ts";

// What Discord renders in one of the places a message has text, which is all that its editor offers there. The bot
// replaces the placeholders in every one of them.
export interface MessageFormat {
	// Custom emojis, as images: where they are not, a standard emoji is still a character like any other
	readonly emojis: boolean;
	readonly markdown: MarkdownMode;
	readonly roles: boolean;
}

// As seen in Discord, for a message sent with every syntax in every place
export const MESSAGE_FORMATS = {
	// The content of a message, and the description of an embed
	content: { emojis: true, markdown: "full", roles: true },
	// The value of an embed's field, where `# ` starts no heading
	fieldValue: { emojis: true, markdown: "no-headings", roles: true },
	// The name of an embed's author, the text of its footer and its URLs: shown as they are written
	plain: { emojis: false, markdown: "off", roles: false },
	// The title of an embed and the name of a field: what is styled inside a line, and no mention
	title: { emojis: true, markdown: "inline", roles: false },
} as const satisfies Record<string, MessageFormat>;
