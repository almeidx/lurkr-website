import Mustache, { type RenderOptions } from "mustache";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";

export type TemplateView = Readonly<Record<string, unknown>>;

// As the bot sets Mustache up: `{` and `}` as its tags, and nothing escaped
const OPTIONS = { escape: (value: string) => value, tags: ["{", "}"] } satisfies RenderOptions;

// What the bot makes of a template: what Mustache rejects is sent as written
export function renderTemplate(template: string, view: TemplateView): string {
	try {
		return Mustache.render(template, view, undefined, OPTIONS);
	} catch {
		return template;
	}
}

// The bot's view: a variable with properties or a section key, as `{user.id}` or `{#level.10}`, is an object with a text
export function templateView(
	placeholders: readonly MessagePlaceholder[],
	samples: Readonly<Record<string, string>>,
	sections: Readonly<Record<string, number>> = {},
): TemplateView {
	const view: Record<string, unknown> = Object.create(null);
	const object = (key: string) => (view[key] ??= Object.create(null)) as Record<string, unknown>;

	for (const { example, name } of placeholders) {
		const value = samples[name] ?? example;
		const [key = "", property] = name.slice(1, -1).split(".");

		if (property !== undefined) {
			object(key)[property] = value;
		} else if (key in sections || placeholders.some((other) => other.name.startsWith(`{${key}.`))) {
			object(key).toString = () => value;
		} else {
			view[key] = value;
		}
	}

	for (const [key, value] of Object.entries(sections)) object(key)[value] = true;

	return view;
}
