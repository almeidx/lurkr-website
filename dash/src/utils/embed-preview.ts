import type { Embed } from "@/lib/guild.ts";
import { ellipsis } from "@/utils/ellipsis.ts";
import {
	EMBED_AUTHOR_NAME_MAX_LENGTH,
	EMBED_DESCRIPTION_MAX_LENGTH,
	EMBED_FIELD_NAME_MAX_LENGTH,
	EMBED_FIELD_VALUE_MAX_LENGTH,
	EMBED_FOOTER_TEXT_MAX_LENGTH,
	EMBED_TITLE_MAX_LENGTH,
	EMBED_URL_MAX_LENGTH,
	MAX_EMBED_FIELDS,
} from "@/utils/embed-limits.ts";
import { isHttpUrl } from "@/utils/is-http-url.ts";
import { renderTemplate, type TemplateView } from "@/utils/message-template.ts";

// An embed as the bot sends it: a part that is not there is empty
export interface RenderedEmbed {
	readonly authorIcon: string;
	readonly authorName: string;
	readonly authorUrl: string;
	readonly color: number | undefined;
	readonly description: string;
	readonly fields: readonly { readonly inline: boolean; readonly name: string; readonly value: string }[];
	readonly footerIcon: string;
	readonly footerText: string;
	readonly image: string;
	readonly thumbnail: string;
	readonly title: string;
	readonly url: string;
}

const EMBED_TOTAL_MAX_LENGTH = 6000;
const FIELDS_PER_ROW = 3;
const FIELD_COLUMNS = 12;

// As the bot's `truncateAndValidateEmbed`: templates rendered, texts trimmed and cut to Discord's limits, bad links and
// what is left without its text dropped, no embed when empty or too long
export function renderEmbed(embed: Embed, view: TemplateView): RenderedEmbed | null {
	const text = (template: string | undefined, maxLength: number) =>
		ellipsis(renderTemplate(template ?? "", view).trim(), maxLength);
	const url = (template: string | undefined) => {
		const rendered = renderTemplate(template ?? "", view);
		return rendered.length <= EMBED_URL_MAX_LENGTH && isHttpUrl(rendered) ? rendered : "";
	};

	const authorName = text(embed.author?.name, EMBED_AUTHOR_NAME_MAX_LENGTH);
	const footerText = text(embed.footer?.text, EMBED_FOOTER_TEXT_MAX_LENGTH);

	const rendered: RenderedEmbed = {
		authorIcon: authorName ? url(embed.author?.icon_url) : "",
		authorName,
		authorUrl: authorName ? url(embed.author?.url) : "",
		color: embed.color,
		description: text(embed.description, EMBED_DESCRIPTION_MAX_LENGTH),
		fields: (embed.fields ?? [])
			.map((field) => ({
				inline: field.inline ?? false,
				name: text(field.name, EMBED_FIELD_NAME_MAX_LENGTH),
				value: text(field.value, EMBED_FIELD_VALUE_MAX_LENGTH),
			}))
			.filter((field) => field.name && field.value)
			.slice(0, MAX_EMBED_FIELDS),
		footerIcon: footerText ? url(embed.footer?.icon_url) : "",
		footerText,
		image: url(embed.image?.url),
		thumbnail: url(embed.thumbnail?.url),
		title: text(embed.title, EMBED_TITLE_MAX_LENGTH),
		url: url(embed.url),
	};

	const { description, fields, image, thumbnail, title } = rendered;
	const length =
		title.length +
		description.length +
		footerText.length +
		authorName.length +
		fields.reduce((sum, field) => sum + field.name.length + field.value.length, 0);
	const isEmpty = !(title || description || fields.length > 0 || footerText || authorName || image || thumbnail);

	return isEmpty || length > EMBED_TOTAL_MAX_LENGTH ? null : rendered;
}

// Discord puts inline fields that follow each other three to a row, and the ones of the last row share its width
export function fieldColumns(fields: readonly { readonly inline?: boolean }[]): string[] {
	const columns: string[] = [];

	for (let start = 0; start < fields.length;) {
		let end = start;
		while (fields[end]?.inline) end++;

		// A field that is not inline has a row to itself, as a run of one does
		const run = Math.max(end - start, 1);
		const lastRow = run % FIELDS_PER_ROW || FIELDS_PER_ROW;

		for (let index = 0; index < run; index++) {
			const span = FIELD_COLUMNS / (index < run - lastRow ? FIELDS_PER_ROW : lastRow);
			const column = (index % FIELDS_PER_ROW) * span + 1;
			columns.push(`${column} / ${column + span}`);
		}

		start += run;
	}

	return columns;
}
