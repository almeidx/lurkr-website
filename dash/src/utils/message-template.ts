import type { MessagePlaceholder } from "@/utils/message-tokens.ts";

export type TemplateView = Readonly<Record<string, unknown>>;

type Token = Section | Text | { readonly type: "name"; readonly value: string };

interface Section {
	readonly children: Token[];
	readonly type: "#" | "^";
	readonly value: string;
}

interface Text {
	readonly type: "text";
	value: string;
}

interface Context {
	readonly parent?: Context;
	readonly view: unknown;
}

const TAG_TYPE = /[!#&/=>^{]/;
const WHITE_SPACE = /\s*/g;
const NON_SPACE = /\S/;
const EQUALS = /\s*=/g;
const CURLY = /\s*\}/g;
const REGEXP_SPECIAL = /[\s#$()*+,.?[\\\]^{|}-]/g;

// What the bot makes of a template: Mustache with `{` and `}` as its tags, nothing escaped, and what it rejects sent as written
export function renderTemplate(template: string, view: TemplateView): string {
	try {
		return render(parse(template), { view });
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

function parse(template: string): Token[] {
	const root: Token[] = [];
	const sections: Section[] = [];
	let tags = compileTags("{ }");
	let line: Text[] = [];
	let hasTag = false;
	let hasNonSpace = false;
	let position = 0;

	const collect = (token: Token) => (sections.at(-1)?.children ?? root).push(token);
	const find = (pattern: RegExp) => {
		pattern.lastIndex = position;
		return pattern.exec(template);
	};
	const skip = (pattern: RegExp) => {
		const match = find(pattern);
		if (match?.index !== position) return false;

		position += match[0].length;
		return true;
	};
	const until = (pattern: RegExp) => {
		const start = position;
		position = find(pattern)?.index ?? template.length;
		return template.slice(start, position);
	};
	// A line with nothing on it but white space and tags that render nothing loses that white space, line break included
	const endLine = () => {
		if (hasTag && !hasNonSpace) for (const token of line) token.value = "";
		line = [];
		hasTag = false;
		hasNonSpace = false;
	};

	while (position < template.length) {
		const text = until(tags.opening);

		for (let start = 0; start < text.length;) {
			const lineBreak = text.indexOf("\n", start);
			const end = lineBreak === -1 ? text.length : lineBreak + 1;
			const token: Text = { type: "text", value: text.slice(start, end) };

			collect(token);
			line.push(token);
			hasNonSpace ||= NON_SPACE.test(token.value);
			if (lineBreak !== -1) endLine();
			start = end;
		}

		if (!skip(tags.opening)) break;

		hasTag = true;

		const type = TAG_TYPE.test(template[position] ?? "") ? template[position++] : "name";
		skip(WHITE_SPACE);

		let value: string;

		if (type === "=") {
			value = until(EQUALS);
			skip(EQUALS);
			until(tags.closing);
		} else if (type === "{") {
			value = until(tags.closingCurly);
			skip(CURLY);
			until(tags.closing);
		} else {
			value = until(tags.closing);
		}

		if (!skip(tags.closing)) throw new Error("Unclosed tag");

		if (type === "#" || type === "^") {
			const section: Section = { children: [], type, value };
			collect(section);
			sections.push(section);
		} else if (type === "/") {
			if (sections.pop()?.value !== value) throw new Error("Unopened or unclosed section");
		} else if (type === "name" || type === "{" || type === "&") {
			collect({ type: "name", value });
			hasNonSpace = true;
		} else if (type === "=") {
			tags = compileTags(value);
		}
	}

	endLine();
	if (sections.length > 0) throw new Error("Unclosed section");

	return root;
}

function compileTags(tags: string) {
	const [opening, closing] = tags.split(/\s+/, 2);
	if (opening === undefined || closing === undefined) throw new Error("Invalid tags");

	const escape = (tag: string) => tag.replaceAll(REGEXP_SPECIAL, String.raw`\$&`);

	return {
		closing: new RegExp(String.raw`\s*${escape(closing)}`, "g"),
		closingCurly: new RegExp(String.raw`\s*${escape(`}${closing}`)}`, "g"),
		opening: new RegExp(String.raw`${escape(opening)}\s*`, "g"),
	};
}

function render(tokens: readonly Token[], context: Context): string {
	let output = "";

	for (const token of tokens) {
		if (token.type === "text") {
			output += token.value;
			continue;
		}

		const value = lookup(token.value, context);

		if (token.type === "name") {
			// An object without a text of its own, as the view is for `{.}`, throws here
			if (value != null) output += value as string;
		} else if (token.type === "^") {
			if (!value) output += render(token.children, context);
		} else if (value) {
			const isView = typeof value === "object" || typeof value === "string" || typeof value === "number";
			output += render(token.children, isView ? { parent: context, view: value } : context);
		}
	}

	return output;
}

// The nearest view that has the name: with dots it is a path, which may end in an own property of a string or a number
function lookup(name: string, context: Context): unknown {
	let value: unknown;

	if (name === ".") {
		value = context.view;
	} else {
		const path = name.indexOf(".") > 0 ? name.split(".") : [name];

		for (let scope: Context | undefined = context; scope; scope = scope.parent) {
			let target = scope.view;
			let found = false;

			for (const [index, key] of path.entries()) {
				if (target == null) break;

				if (index === path.length - 1) {
					found =
						typeof target === "object" ? key in target : path.length > 1 && Object.hasOwn(new Object(target), key);
				}

				target = (target as Record<string, unknown>)[key];
			}

			if (found) {
				value = target;
				break;
			}
		}
	}

	return typeof value === "function" ? (value as () => unknown).call(context.view) : value;
}
