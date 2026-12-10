import { Button, toast } from "@heroui/react";
import { Fragment, type ReactNode, useState } from "react";
import { ColorPicker } from "@/components/dashboard/ColorPicker.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { SubField, useNestedForm } from "@/components/dashboard/SubField.tsx";
import { Separator } from "@/components/Separator.tsx";
import type { Embed } from "@/lib/guild.ts";
import {
	EMBED_AUTHOR_NAME_MAX_LENGTH,
	EMBED_DESCRIPTION_MAX_LENGTH,
	EMBED_FOOTER_TEXT_MAX_LENGTH,
	EMBED_TITLE_MAX_LENGTH,
	EMBED_URL_MAX_LENGTH,
} from "@/utils/embed-limits.ts";
import { MESSAGE_FORMATS } from "@/utils/message-format.ts";
import { embedFromValues, type EmbedValues, embedValues } from "./embed-values.ts";
import { EmbedFieldsBuilder } from "./EmbedFieldsBuilder.tsx";
import { type EmbedAutocomplete, EmbedMessageInput } from "./EmbedInputs.tsx";
import { OverwriteJsonDialog } from "./OverwriteJsonDialog.tsx";

/**
 * Edits the embed in the form field `name`, which holds `EmbedValues` (`embedValues(…)`, checked by
 * `embedValuesSchema`). Each input is a field under it, e.g. `${name}.fields[1].name`, with its errors under it.
 */
export function EmbedBuilder({ actions, emojis, name, placeholders, roles }: EmbedBuilderProps) {
	const form = useNestedForm();
	const [revision, setRevision] = useState(0);

	function currentJson() {
		return JSON.stringify(embedFromValues(form.getFieldValue(name) as EmbedValues) ?? {});
	}

	function handleCopyEmbed() {
		void navigator.clipboard.writeText(currentJson());
		toast.success("Copied to clipboard");
	}

	function handleOverwriteJson(embed: Embed) {
		form.setFieldValue(name, embedValues(embed));
		setRevision((revision) => revision + 1);
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col-reverse items-start justify-between gap-4 xl:flex-row">
				<SubField<string> name={`${name}.color`}>
					{(field) => (
						<div className="flex flex-col gap-2">
							<Label htmlFor={field.name}>Color</Label>

							<ColorPicker
								{...fieldAria(field)}
								aria-label="Color"
								id={field.name}
								onBlur={field.handleBlur}
								onChange={field.handleChange}
								value={field.state.value}
							/>

							<FieldError field={field} />
						</div>
					)}
				</SubField>

				<div className="flex flex-wrap gap-2">
					{actions}

					<Button onPress={handleCopyEmbed} size="sm" variant="tertiary">
						Copy Embed
					</Button>

					<OverwriteJsonDialog currentJson={currentJson} onApply={handleOverwriteJson} />
				</div>
			</div>

			{/* An editor keeps its undo history while it is mounted: that of another embed must not come back */}
			<Fragment key={revision}>
				<div className="flex flex-col gap-4 md:flex-row">
					<EmbedMessageInput
						className="md:basis-1/2"
						emojis={emojis}
						format={MESSAGE_FORMATS.title}
						label="Title"
						max={EMBED_TITLE_MAX_LENGTH}
						name={`${name}.title`}
						placeholder="Enter title"
						placeholders={placeholders}
					/>

					<EmbedUrlInput
						className="md:basis-1/2"
						label="URL"
						name={`${name}.url`}
						placeholder="Enter URL"
						placeholders={placeholders}
					/>
				</div>

				<EmbedMessageInput
					emojis={emojis}
					label="Description"
					max={EMBED_DESCRIPTION_MAX_LENGTH}
					name={`${name}.description`}
					placeholder="Enter description"
					placeholders={placeholders}
					roles={roles}
				/>

				<Separator />

				<EmbedMessageInput
					format={MESSAGE_FORMATS.plain}
					label="Author Name"
					max={EMBED_AUTHOR_NAME_MAX_LENGTH}
					name={`${name}.author.name`}
					placeholder="Enter author name"
					placeholders={placeholders}
				/>

				<div className="flex flex-col gap-4 md:flex-row">
					<EmbedUrlInput
						className="md:basis-1/2"
						label="Author Icon"
						name={`${name}.author.icon_url`}
						placeholder="Enter author icon URL"
						placeholders={placeholders}
					/>

					<EmbedUrlInput
						className="md:basis-1/2"
						label="Author URL"
						name={`${name}.author.url`}
						placeholder="Enter author URL"
						placeholders={placeholders}
					/>
				</div>

				<Separator />

				<div className="flex flex-col gap-4 md:flex-row">
					<EmbedMessageInput
						className="md:basis-1/2"
						format={MESSAGE_FORMATS.plain}
						label="Footer Text"
						max={EMBED_FOOTER_TEXT_MAX_LENGTH}
						name={`${name}.footer.text`}
						placeholder="Enter footer text"
						placeholders={placeholders}
					/>

					<EmbedUrlInput
						className="md:basis-1/2"
						label="Footer Icon"
						name={`${name}.footer.icon_url`}
						placeholder="Footer icon URL"
						placeholders={placeholders}
					/>
				</div>

				<Separator />

				<div className="flex flex-col gap-4 md:flex-row">
					<EmbedUrlInput
						className="md:basis-1/2"
						label="Image URL"
						name={`${name}.image.url`}
						placeholder="Enter image URL"
						placeholders={placeholders}
					/>

					<EmbedUrlInput
						className="md:basis-1/2"
						label="Thumbnail URL"
						name={`${name}.thumbnail.url`}
						placeholder="Enter thumbnail URL"
						placeholders={placeholders}
					/>
				</div>

				<Separator />

				<EmbedFieldsBuilder emojis={emojis} name={`${name}.fields`} placeholders={placeholders} roles={roles} />
			</Fragment>
		</div>
	);
}

function EmbedUrlInput(props: Pick<EmbedAutocomplete, "placeholders"> & EmbedUrlInputProps) {
	return <EmbedMessageInput {...props} format={MESSAGE_FORMATS.url} max={EMBED_URL_MAX_LENGTH} showMax={false} />;
}

interface EmbedUrlInputProps {
	readonly className?: string;
	readonly label: string;
	readonly name: string;
	readonly placeholder: string;
}

interface EmbedBuilderProps extends EmbedAutocomplete {
	/** Buttons shown before the builder's own. */
	readonly actions?: ReactNode;
	/** The form field of the embed, e.g. `xpMessageEmbed`. */
	readonly name: string;
}
