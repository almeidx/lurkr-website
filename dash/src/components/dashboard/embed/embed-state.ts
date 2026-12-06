import { createContext, useMemo, useState } from "react";
import type { Embed } from "@/lib/guild.ts";
import { BRAND_COLOR } from "@/utils/constants.ts";
import type { EmbedFieldState } from "./EmbedFieldsBuilder.tsx";

// Kept by what also shows the embed, and given to the builder in a context: a prop would render all that is between
export const EmbedStateContext = createContext<EmbedState | null>(null);

export function useEmbedState(defaultValue: Embed | null) {
	const [embedState, setEmbedState] = useState(() => generateDefaultEmbedState(defaultValue ?? {}));
	const [fields, setFields] = useState(() => toFieldStates(defaultValue?.fields));
	const [revision, setRevision] = useState(0);

	const embed = useMemo(() => {
		const embed: Embed = {};

		if (embedState.title) {
			embed.title = embedState.title;
		}

		if (embedState.description) {
			embed.description = embedState.description;
		}

		if (embedState.url) {
			embed.url = embedState.url;
		}

		if (embedState.author_name) {
			embed.author = {
				name: embedState.author_name,
			};

			if (embedState.author_icon_url) {
				embed.author.icon_url = embedState.author_icon_url;
			}

			if (embedState.author_url) {
				embed.author.url = embedState.author_url;
			}
		}

		if (embedState.footer_text) {
			embed.footer = {
				text: embedState.footer_text,
			};

			if (embedState.footer_icon_url) {
				embed.footer.icon_url = embedState.footer_icon_url;
			}
		}

		if (embedState.image_url) {
			embed.image = {
				url: embedState.image_url,
			};
		}

		if (embedState.thumbnail_url) {
			embed.thumbnail = {
				url: embedState.thumbnail_url,
			};
		}

		embed.color = Number.parseInt(embedState.color.replace("#", ""), 16);

		if (fields.length) {
			embed.fields = fields.map((field) => ({
				inline: field.inline,
				name: field.name,
				value: field.value,
			}));
		}

		return embed;
	}, [embedState, fields]);

	function overwrite(embed: Embed) {
		setEmbedState(generateDefaultEmbedState(embed));
		setFields(toFieldStates(embed.fields));
		setRevision((revision) => revision + 1);
	}

	return {
		embedState,
		fields,
		// What the form submits: an embed with nothing but its colour is no embed
		json: Object.keys(embed).length === 1 && embed.color ? "{}" : JSON.stringify(embed),
		overwrite,
		revision,
		setEmbedState,
		setFields,
		value: embed,
	};
}

function generateDefaultEmbedState(val: Embed) {
	return {
		author_icon_url: val.author?.icon_url ?? "",
		author_name: val.author?.name ?? "",
		author_url: val.author?.url ?? "",
		color: val.color ? `#${val.color.toString(16).padStart(6, "0")}` : BRAND_COLOR,
		description: val.description ?? "",
		footer_icon_url: val.footer?.icon_url ?? "",
		footer_text: val.footer?.text ?? "",
		image_url: val.image?.url ?? "",
		thumbnail_url: val.thumbnail?.url ?? "",
		title: val.title ?? "",
		url: val.url ?? "",
	};
}

function toFieldStates(fields: Embed["fields"]): EmbedFieldState[] {
	return fields?.map((field) => ({ ...field, inline: field.inline ?? false, key: crypto.randomUUID() })) ?? [];
}

export type EmbedState = ReturnType<typeof useEmbedState>;
