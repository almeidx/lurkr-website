import type { Embed } from "@/modules/dashboard/api-types.ts";

// The templates as the editors hold them, saved or not, and the level or milestone they are rendered for
export type TemplateRenderRequest =
	| { readonly embed: Embed | null; readonly kind: "xp"; readonly level: number; readonly message: string | null }
	| { readonly kind: "milestone"; readonly message: string | null; readonly milestone: number };

// What the bot would send to Discord: `null` for a part it would not send
export interface RenderedMessage {
	readonly content: string | null;
	readonly embed: Embed | null;
}
