import { Button, toast } from "@heroui/react";
import { useMemo, useState } from "react";
import { Separator } from "@/components/Separator.tsx";
import type { Embed, Emoji, Role } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { BRAND_COLOR } from "@/utils/constants.ts";
import {
	EMBED_AUTHOR_NAME_MAX_LENGTH,
	EMBED_DESCRIPTION_MAX_LENGTH,
	EMBED_FOOTER_TEXT_MAX_LENGTH,
	EMBED_TITLE_MAX_LENGTH,
	EMBED_URL_MAX_LENGTH,
	EMBED_URL_MIN_LENGTH,
} from "@/utils/embed-limits.ts";
import { MESSAGE_FORMATS } from "@/utils/message-format.ts";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";
import { ColorPicker } from "../ColorPicker.tsx";
import { Label } from "../Label.tsx";
import { MessageEditor } from "../message-editor/MessageEditor.tsx";
import { EmbedFieldsBuilder, type EmbedFieldState } from "./EmbedFieldsBuilder.tsx";
import { OverwriteJsonDialog } from "./OverwriteJsonDialog.tsx";

export function EmbedBuilder({ defaultValue, emojis, roles, placeholders }: EmbedBuilderProps) {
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

	const [embedState, setEmbedState] = useState(() => generateDefaultEmbedState(defaultValue ?? {}));
	const [fields, setFields] = useState(() => toFieldStates(defaultValue?.fields));
	// An editor keeps its undo history for as long as it is mounted: one of another embed must not come back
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

		if (Object.keys(embed).length === 1 && embed.color) {
			return "{}";
		}

		return JSON.stringify(embed);
	}, [embedState, fields]);

	function handleChange(key: keyof typeof embedState, value: string) {
		setEmbedState((prevState) => ({ ...prevState, [key]: value }));
	}

	function handleCopyEmbed() {
		void navigator.clipboard.writeText(embed);
		toast.success("Copied to clipboard");
	}

	function handleOverwriteJson(embed: Embed) {
		setEmbedState(generateDefaultEmbedState(embed));
		setFields(toFieldStates(embed.fields));
		setRevision((revision) => revision + 1);
	}

	return (
		<div className="flex flex-col gap-4">
			<input name={"xpMessageEmbed" satisfies SettingField} type="hidden" value={embed} />

			<div className="flex flex-col-reverse items-start justify-between gap-4 xl:flex-row">
				<div className="flex flex-col gap-2">
					<Label htmlFor="embed-color">Color</Label>

					<ColorPicker
						aria-label="Color"
						id="embed-color"
						name="embed-color"
						onChange={(color) => handleChange("color", color)}
						value={embedState.color}
					/>
				</div>

				<div className="flex gap-2">
					<Button onPress={handleCopyEmbed} size="sm" variant="tertiary">
						Copy Embed
					</Button>

					<OverwriteJsonDialog currentJson={embed} onApply={handleOverwriteJson} />
				</div>
			</div>

			<div className="flex flex-col gap-4 md:flex-row">
				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-title" id="embed-title-label" sub={`Max. ${EMBED_TITLE_MAX_LENGTH} chars`}>
						Title
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.title}
						id="embed-title"
						key={revision}
						max={EMBED_TITLE_MAX_LENGTH}
						min={1}
						placeholder="Enter title"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("title", value)}
						value={embedState.title}
					/>
				</div>

				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-url" id="embed-url-label">
						URL
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-url"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Enter URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("url", value)}
						value={embedState.url}
					/>
				</div>
			</div>

			<div className="flex flex-col gap-2">
				<Label
					htmlFor="embed-description"
					id="embed-description-label"
					sub={`Max. ${EMBED_DESCRIPTION_MAX_LENGTH} chars`}
				>
					Description
				</Label>

				<MessageEditor
					emojis={emojis}
					id="embed-description"
					key={revision}
					max={EMBED_DESCRIPTION_MAX_LENGTH}
					min={1}
					placeholder="Enter description"
					placeholders={placeholders}
					roles={roles}
					setValue={(value) => handleChange("description", value)}
					value={embedState.description}
				/>
			</div>

			<Separator />

			<div className="flex flex-col gap-2">
				<Label
					htmlFor="embed-author-name"
					id="embed-author-name-label"
					sub={`Max. ${EMBED_AUTHOR_NAME_MAX_LENGTH} chars`}
				>
					Author Name
				</Label>

				<MessageEditor
					emojis={emojis}
					emulateInput
					format={MESSAGE_FORMATS.plain}
					id="embed-author-name"
					key={revision}
					max={EMBED_AUTHOR_NAME_MAX_LENGTH}
					min={1}
					placeholder="Enter author name"
					placeholders={placeholders}
					roles={roles}
					setValue={(value) => handleChange("author_name", value)}
					value={embedState.author_name}
				/>
			</div>

			<div className="flex flex-col gap-4 md:flex-row">
				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-author-icon" id="embed-author-icon-label">
						Author Icon
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-author-icon"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Enter author icon URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("author_icon_url", value)}
						value={embedState.author_icon_url}
					/>
				</div>

				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-author-url" id="embed-author-url-label">
						Author URL
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-author-url"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Enter author URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("author_url", value)}
						value={embedState.author_url}
					/>
				</div>
			</div>

			<Separator />

			<div className="flex flex-col gap-4 md:flex-row">
				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label
						htmlFor="embed-footer-text"
						id="embed-footer-text-label"
						sub={`Max. ${EMBED_FOOTER_TEXT_MAX_LENGTH} chars`}
					>
						Footer Text
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-footer-text"
						key={revision}
						max={EMBED_FOOTER_TEXT_MAX_LENGTH}
						min={1}
						placeholder="Enter footer text"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("footer_text", value)}
						value={embedState.footer_text}
					/>
				</div>

				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-footer-icon" id="embed-footer-icon-label">
						Footer Icon
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-footer-icon"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Footer icon URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("footer_icon_url", value)}
						value={embedState.footer_icon_url}
					/>
				</div>
			</div>

			<Separator />

			<div className="flex flex-col gap-4 md:flex-row">
				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-image-url" id="embed-image-url-label">
						Image URL
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-image-url"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Enter image URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("image_url", value)}
						value={embedState.image_url}
					/>
				</div>

				<div className="flex flex-col gap-2 md:basis-1/2">
					<Label htmlFor="embed-thumbnail-url" id="embed-thumbnail-url-label">
						Thumbnail URL
					</Label>

					<MessageEditor
						emojis={emojis}
						emulateInput
						format={MESSAGE_FORMATS.plain}
						id="embed-thumbnail-url"
						key={revision}
						max={EMBED_URL_MAX_LENGTH}
						min={EMBED_URL_MIN_LENGTH}
						placeholder="Enter thumbnail URL"
						placeholders={placeholders}
						roles={roles}
						setValue={(value) => handleChange("thumbnail_url", value)}
						value={embedState.thumbnail_url}
					/>
				</div>
			</div>

			<Separator />

			<EmbedFieldsBuilder
				emojis={emojis}
				fields={fields}
				placeholders={placeholders}
				roles={roles}
				setFields={setFields}
			/>
		</div>
	);
}

function toFieldStates(fields: Embed["fields"]): EmbedFieldState[] {
	return fields?.map((field) => ({ ...field, inline: field.inline ?? false, key: crypto.randomUUID() })) ?? [];
}

interface EmbedBuilderProps {
	readonly defaultValue: Embed | null;
	readonly emojis: Emoji[];
	readonly roles: Role[];
	readonly placeholders: MessagePlaceholder[];
}
