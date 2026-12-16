import { array, boolean, check, maxLength, minLength, object, pipe, string, transform } from "valibot";
import { BRAND_COLOR } from "@/lib/site.ts";
import type { Embed } from "@/modules/dashboard/api-types.ts";
import {
	EMBED_AUTHOR_NAME_MAX_LENGTH,
	EMBED_DESCRIPTION_MAX_LENGTH,
	EMBED_FIELD_NAME_MAX_LENGTH,
	EMBED_FIELD_VALUE_MAX_LENGTH,
	EMBED_FOOTER_TEXT_MAX_LENGTH,
	EMBED_TITLE_MAX_LENGTH,
	EMBED_URL_MAX_LENGTH,
	EMBED_URL_MIN_LENGTH,
	MAX_EMBED_FIELDS,
} from "@/modules/dashboard/messages/embed/embed-limits.ts";
import { decimalColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { hexColor } from "@/utils/schemas.ts";

/**
 * What the inputs of the embed builder hold, in the shape of an `Embed` so that a schema issue has the path of its
 * input. A text left empty is left out of the embed.
 */
export interface EmbedValues {
	author: { icon_url: string; name: string; url: string };
	/** A `#rrggbb` hex. */
	color: string;
	description: string;
	fields: EmbedFieldValues[];
	footer: { icon_url: string; text: string };
	image: { url: string };
	thumbnail: { url: string };
	title: string;
	url: string;
}

export interface EmbedFieldValues {
	inline: boolean;
	/** Tells the field from the others while it is edited: its editors, and their undo history, stay with it. */
	key: string;
	name: string;
	value: string;
}

export function newEmbedField(): EmbedFieldValues {
	return { inline: false, key: crypto.randomUUID(), name: "", value: "" };
}

const savedFieldKeys = new WeakMap<object, string>();

/**
 * The key of a field as the API sent it, made up the first time the field is seen. The form's values are worked out
 * from the cached settings on every render and have to come out the same, so the key is remembered for the field's
 * object rather than made anew: the cache hands out the same object until the field changes.
 */
function savedFieldKey(field: object) {
	let key = savedFieldKeys.get(field);

	if (!key) {
		key = crypto.randomUUID();
		savedFieldKeys.set(field, key);
	}

	return key;
}

/** The values of the embed builder for `embed`, or for an empty embed. */
export function embedValues(embed: Embed | null): EmbedValues {
	return {
		author: {
			icon_url: embed?.author?.icon_url ?? "",
			name: embed?.author?.name ?? "",
			url: embed?.author?.url ?? "",
		},
		// 0 is black, a colour like any other
		color: typeof embed?.color === "number" ? decimalColorToHex(embed.color) : BRAND_COLOR,
		description: embed?.description ?? "",
		fields:
			embed?.fields?.map((field) => ({
				inline: field.inline ?? false,
				key: savedFieldKey(field),
				name: field.name,
				value: field.value,
			})) ?? [],
		footer: { icon_url: embed?.footer?.icon_url ?? "", text: embed?.footer?.text ?? "" },
		image: { url: embed?.image?.url ?? "" },
		thumbnail: { url: embed?.thumbnail?.url ?? "" },
		title: embed?.title ?? "",
		url: embed?.url ?? "",
	};
}

/**
 * The embed the values make, without its empty texts. An author or a footer without its name or text is left out with
 * its icon and URL, as Discord shows neither without it. An embed of nothing but its colour is no embed, `null`.
 */
export function embedFromValues(values: EmbedValues): Embed | null {
	const { author, footer } = values;
	const embed: Embed = {};

	if (values.title) embed.title = values.title;
	if (values.description) embed.description = values.description;
	if (values.url) embed.url = values.url;

	if (author.name) {
		embed.author = { name: author.name };
		if (author.icon_url) embed.author.icon_url = author.icon_url;
		if (author.url) embed.author.url = author.url;
	}

	if (footer.text) {
		embed.footer = { text: footer.text };
		if (footer.icon_url) embed.footer.icon_url = footer.icon_url;
	}

	if (values.image.url) embed.image = { url: values.image.url };
	if (values.thumbnail.url) embed.thumbnail = { url: values.thumbnail.url };
	if (values.fields.length) embed.fields = values.fields.map(({ inline, name, value }) => ({ inline, name, value }));

	if (!Object.keys(embed).length) {
		return null;
	}

	embed.color = Number.parseInt(values.color.slice(1), 16);
	return embed;
}

function text(max: number) {
	return pipe(string(), maxLength(max, `Must be at most ${max.toLocaleString("en")} characters`));
}

const url = pipe(
	text(EMBED_URL_MAX_LENGTH),
	check(
		(value) => value === "" || value.length >= EMBED_URL_MIN_LENGTH,
		`Must be at least ${EMBED_URL_MIN_LENGTH} characters`,
	),
);

/** Checks the values of the embed builder, and turns them into the embed they make (`embedFromValues`). */
export const embedValuesSchema = pipe(
	object({
		author: object({ icon_url: url, name: text(EMBED_AUTHOR_NAME_MAX_LENGTH), url }),
		color: hexColor(`Must be a colour like ${BRAND_COLOR}`),
		description: text(EMBED_DESCRIPTION_MAX_LENGTH),
		fields: pipe(
			array(
				object({
					inline: boolean(),
					key: string(),
					name: pipe(text(EMBED_FIELD_NAME_MAX_LENGTH), minLength(1, "Required")),
					value: pipe(text(EMBED_FIELD_VALUE_MAX_LENGTH), minLength(1, "Required")),
				}),
			),
			maxLength(MAX_EMBED_FIELDS, `Must have at most ${MAX_EMBED_FIELDS} fields`),
		),
		footer: object({ icon_url: url, text: text(EMBED_FOOTER_TEXT_MAX_LENGTH) }),
		image: object({ url }),
		thumbnail: object({ url }),
		title: text(EMBED_TITLE_MAX_LENGTH),
		url,
	}),
	transform(embedFromValues),
);
