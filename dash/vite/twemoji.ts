import { cpSync, createReadStream, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";

const MODULE_ID = "virtual:twemoji";

// As they are in the name of an image
const JOINER = "200d";
const SELECTOR = "fe0f";
const SKIN_TONES = String.raw`\u{1f3fb}-\u{1f3ff}`;
const RESOLVED_ID = `\0${MODULE_ID}`;

const require = createRequire(import.meta.url);
const packageFile = require.resolve("@discordapp/twemoji/package.json");
const svgDirectory = join(dirname(packageFile), "dist/svg");
const { version } = JSON.parse(readFileSync(packageFile, "utf8")) as { version: string };

// Under `/assets`, which is cached for good: the version in the path is what makes another version another file
const directory = `assets/twemoji-${version}`;

// The names of the images, without `.svg`: the code points of an emoji, as `twemojiFileName` gives them
export function twemojiFiles(): Set<string> {
	return new Set(readdirSync(svgDirectory).map((file) => file.slice(0, -".svg".length)));
}

// The emojis are drawn with Twemoji, the images Discord draws them with: its own build of it, whose files are the
// ones its client has. They are files of the site, not of its scripts: copied as they are, and served from the
// package while developing. This module is where they are, and what it takes to find an emoji in a text.
export function twemoji(): Plugin {
	return {
		configureServer(server) {
			server.middlewares.use(`/${directory}`, (request, response, next) => {
				const name = request.url?.split("?")[0]?.slice(1) ?? "";

				if (!/^[\da-f-]+\.svg$/.test(name)) {
					next();
					return;
				}

				response.setHeader("Content-Type", "image/svg+xml");
				response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
				createReadStream(join(svgDirectory, name))
					.on("error", () => {
						response.statusCode = 404;
						response.end();
					})
					.pipe(response);
			});
		},
		load(id) {
			return id === RESOLVED_ID
				? Object.entries({ base: `/${directory}/`, ...emojiPatterns() })
						.map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
						.join("\n")
				: undefined;
		},
		name: "twemoji",
		resolveId(id) {
			return id === MODULE_ID ? RESOLVED_ID : undefined;
		},
		writeBundle(options) {
			if (this.environment.name === "client" && options.dir) {
				cpSync(svgDirectory, join(options.dir, directory), { recursive: true });
			}
		},
	};
}

// The parts of the pattern that finds an emoji, as the source of character classes and alternations: which
// characters are drawn as an emoji by themselves, which only before a variation selector, which take a skin tone,
// which pairs of regional indicators are a flag, and which emojis a zero-width joiner makes one of. Only what Twemoji
// has an image for is in them.
function emojiPatterns() {
	const files = twemojiFiles();
	const emojiPresentation: number[] = [];
	const textPresentation: number[] = [];
	const joined = new Map<string, { readonly parts: string[]; readonly toned: Set<number> }>();
	const modifierBases: number[] = [];
	const flags = new Map<number, number[]>();

	for (const emoji of JSON.parse(
		readFileSync(require.resolve("emojibase-data/en/data.json"), "utf8"),
	) as DatasetEmoji[]) {
		const [codePoint, ...rest] = Array.from(emoji.emoji.replaceAll("\uFE0F", ""), (character) =>
			character.codePointAt(0),
		);
		if (codePoint === undefined || rest.length > 0 || !files.has(codePoint.toString(16))) continue;

		(emoji.type === 1 ? emojiPresentation : textPresentation).push(codePoint);
		if (files.has(`${codePoint.toString(16)}-1f3fb`)) modifierBases.push(codePoint);
	}

	for (const file of files) {
		const parts = file.split("-");

		if (parts.includes(JOINER)) {
			// The same sequence in every skin tone is one entry, which says where a skin tone can be
			const untoned = parts.filter((part) => !isSkinTone(part));
			const sequence = joined.get(untoned.join("-")) ?? { parts: untoned, toned: new Set() };
			let index = -1;

			for (const part of parts) {
				if (isSkinTone(part)) {
					sequence.toned.add(index);
				} else {
					index++;
				}
			}

			joined.set(untoned.join("-"), sequence);
			continue;
		}

		const [first, second, ...rest] = parts.map((codePoint) => Number.parseInt(codePoint, 16));

		if (first !== undefined && second !== undefined && rest.length === 0 && isRegional(first) && isRegional(second)) {
			flags.set(first, [...(flags.get(first) ?? []), second]);
		}
	}

	const textPresented = new Set(textPresentation.map((codePoint) => codePoint.toString(16)));
	const joinedSequences = [...joined]
		// The longest first: a family of three is the start of a family of four
		.toSorted(([, a], [, b]) => b.parts.length - a.parts.length)
		.map(([name, { parts, toned }]) =>
			parts
				.map((part, index) => {
					if (part === JOINER) return String.raw`\u200D`;
					if (part === SELECTOR) return String.raw`\uFE0F`;

					// A skin tone is asked for where the sequence only has an image with one
					const tone = toned.has(index) ? `[${SKIN_TONES}]${files.has(name) ? "?" : ""}` : "";
					// Twemoji names the eye in a speech bubble without the selectors its characters are written with
					const selector = !tone && textPresented.has(part) && parts[index + 1] !== SELECTOR ? String.raw`\uFE0F?` : "";

					return `${escape(Number.parseInt(part, 16))}${tone}${selector}`;
				})
				.join(""),
		)
		.join("|");

	return {
		emojiPresentation: characterClass(emojiPresentation),
		flags: [...flags].map(([first, seconds]) => `${escape(first)}[${characterClass(seconds)}]`).join("|"),
		joinedSequences,
		modifierBases: characterClass(modifierBases),
		textPresentation: characterClass(textPresentation),
	};
}

function isSkinTone(part: string) {
	return /^1f3f[b-f]$/.test(part);
}

function isRegional(codePoint: number) {
	return codePoint >= 0x1_f1_e6 && codePoint <= 0x1_f1_ff;
}

function characterClass(codePoints: readonly number[]) {
	const ranges: [first: number, last: number][] = [];

	for (const codePoint of codePoints.toSorted((a, b) => a - b)) {
		const range = ranges.at(-1);

		if (range && codePoint <= range[1] + 1) {
			range[1] = codePoint;
		} else {
			ranges.push([codePoint, codePoint]);
		}
	}

	return ranges.map(([first, last]) => (first === last ? escape(first) : `${escape(first)}-${escape(last)}`)).join("");
}

function escape(codePoint: number) {
	return `\\u{${codePoint.toString(16)}}`;
}

interface DatasetEmoji {
	readonly emoji: string;
	// 0 when it is drawn as text unless a variation selector follows it, 1 when it is drawn as an emoji
	readonly type: number;
}
