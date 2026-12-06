import { Button, toast } from "@heroui/react";
import { Fragment, use } from "react";
import { Separator } from "@/components/Separator.tsx";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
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
import { EmbedStateContext } from "./embed-state.ts";
import { EmbedFieldsBuilder } from "./EmbedFieldsBuilder.tsx";
import { OverwriteJsonDialog } from "./OverwriteJsonDialog.tsx";

export function EmbedBuilder({ emojis, roles, placeholders }: EmbedBuilderProps) {
	const state = use(EmbedStateContext)!;
	const { embedState, fields, json: embed, revision, setEmbedState, setFields } = state;

	function handleChange(key: keyof typeof embedState, value: string) {
		setEmbedState((prevState) => ({ ...prevState, [key]: value }));
	}

	function handleCopyEmbed() {
		void navigator.clipboard.writeText(embed);
		toast.success("Copied to clipboard");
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

					<OverwriteJsonDialog currentJson={embed} onApply={state.overwrite} />
				</div>
			</div>

			{/* An editor keeps its undo history while it is mounted: that of another embed must not come back */}
			<Fragment key={revision}>
				<div className="flex flex-col gap-4 md:flex-row">
					<div className="flex flex-col gap-2 md:basis-1/2">
						<Label htmlFor="embed-title" id="embed-title-label" sub={`Max. ${EMBED_TITLE_MAX_LENGTH} chars`}>
							Title
						</Label>

						<MessageEditor
							emojis={emojis}
							format={MESSAGE_FORMATS.title}
							id="embed-title"
							max={EMBED_TITLE_MAX_LENGTH}
							min={1}
							placeholder="Enter title"
							placeholders={placeholders}
							setValue={(value) => handleChange("title", value)}
							value={embedState.title}
						/>
					</div>

					<div className="flex flex-col gap-2 md:basis-1/2">
						<Label htmlFor="embed-url" id="embed-url-label">
							URL
						</Label>

						<MessageEditor
							format={MESSAGE_FORMATS.url}
							id="embed-url"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Enter URL"
							placeholders={placeholders}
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
						format={MESSAGE_FORMATS.plain}
						id="embed-author-name"
						max={EMBED_AUTHOR_NAME_MAX_LENGTH}
						min={1}
						placeholder="Enter author name"
						placeholders={placeholders}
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
							format={MESSAGE_FORMATS.url}
							id="embed-author-icon"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Enter author icon URL"
							placeholders={placeholders}
							setValue={(value) => handleChange("author_icon_url", value)}
							value={embedState.author_icon_url}
						/>
					</div>

					<div className="flex flex-col gap-2 md:basis-1/2">
						<Label htmlFor="embed-author-url" id="embed-author-url-label">
							Author URL
						</Label>

						<MessageEditor
							format={MESSAGE_FORMATS.url}
							id="embed-author-url"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Enter author URL"
							placeholders={placeholders}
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
							format={MESSAGE_FORMATS.plain}
							id="embed-footer-text"
							max={EMBED_FOOTER_TEXT_MAX_LENGTH}
							min={1}
							placeholder="Enter footer text"
							placeholders={placeholders}
							setValue={(value) => handleChange("footer_text", value)}
							value={embedState.footer_text}
						/>
					</div>

					<div className="flex flex-col gap-2 md:basis-1/2">
						<Label htmlFor="embed-footer-icon" id="embed-footer-icon-label">
							Footer Icon
						</Label>

						<MessageEditor
							format={MESSAGE_FORMATS.url}
							id="embed-footer-icon"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Footer icon URL"
							placeholders={placeholders}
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
							format={MESSAGE_FORMATS.url}
							id="embed-image-url"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Enter image URL"
							placeholders={placeholders}
							setValue={(value) => handleChange("image_url", value)}
							value={embedState.image_url}
						/>
					</div>

					<div className="flex flex-col gap-2 md:basis-1/2">
						<Label htmlFor="embed-thumbnail-url" id="embed-thumbnail-url-label">
							Thumbnail URL
						</Label>

						<MessageEditor
							format={MESSAGE_FORMATS.url}
							id="embed-thumbnail-url"
							max={EMBED_URL_MAX_LENGTH}
							min={EMBED_URL_MIN_LENGTH}
							placeholder="Enter thumbnail URL"
							placeholders={placeholders}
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
			</Fragment>
		</div>
	);
}

interface EmbedBuilderProps {
	readonly emojis: Emoji[];
	readonly roles: Role[];
	readonly placeholders: MessagePlaceholder[];
}
