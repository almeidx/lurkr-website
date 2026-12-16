import type { MarkdownMode } from "@/modules/dashboard/messages/message-markdown.ts";

// What Discord renders in a field: custom emojis and role mentions are plain text where it does not
export interface MessageFormat {
	readonly emojis: boolean;
	readonly markdown: MarkdownMode;
	readonly multiline: boolean;
	readonly roles: boolean;
	// Whether a space follows what a picker inserts, and replaces a line break pasted into a single line
	readonly spaced: boolean;
}

export const MESSAGE_FORMATS = {
	content: { emojis: true, markdown: "full", multiline: true, roles: true, spaced: true },
	fieldValue: { emojis: true, markdown: "no-headings", multiline: true, roles: true, spaced: true },
	plain: { emojis: false, markdown: "off", multiline: false, roles: false, spaced: true },
	title: { emojis: true, markdown: "inline", multiline: false, roles: false, spaced: true },
	url: { emojis: false, markdown: "off", multiline: false, roles: false, spaced: false },
} as const satisfies Record<string, MessageFormat>;
