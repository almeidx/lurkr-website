import { Button } from "@heroui/react";
import { type Dispatch, Fragment, type SetStateAction } from "react";
import Plus from "~icons/gravity-ui/plus";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { Separator } from "@/components/Separator.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import type { Embed, Emoji, Role } from "@/lib/guild.ts";
import { EMBED_FIELD_NAME_MAX_LENGTH, EMBED_FIELD_VALUE_MAX_LENGTH, MAX_EMBED_FIELDS } from "@/utils/embed-limits.ts";
import { MESSAGE_FORMATS } from "@/utils/message-format.ts";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";
import { Label } from "../Label.tsx";
import { MessageEditor } from "../message-editor/MessageEditor.tsx";

export function EmbedFieldsBuilder({ fields, setFields, emojis, roles, placeholders }: EmbedFieldsBuilderProps) {
	function handleAddNewField() {
		if (fields.length >= MAX_EMBED_FIELDS) {
			return;
		}

		setFields((prevState) => [...prevState, { inline: false, key: crypto.randomUUID(), name: "", value: "" }]);
	}

	function handleFieldChange(index: number, update: (field: EmbedFieldState) => EmbedFieldState) {
		setFields((prevState) => prevState.map((field, i) => (i === index ? update(field) : field)));
	}

	function handleDeleteField(index: number) {
		setFields((prevState) => prevState.filter((_, i) => i !== index));
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label sub={`Max. ${MAX_EMBED_FIELDS}`}>Fields</Label>

				<Button isDisabled={fields.length >= MAX_EMBED_FIELDS} onPress={handleAddNewField} size="sm" variant="tertiary">
					<Plus />
					Add new field
				</Button>
			</div>

			{fields.map((field, index) => (
				<Fragment key={field.key}>
					{index === 0 ? null : <Separator />}

					<div className="flex flex-col gap-4">
						{/* On a phone the name has the row to itself, and what follows it the one below */}
						<div className="flex flex-wrap items-end gap-x-4 gap-y-2">
							<div className="flex min-w-0 basis-full flex-col gap-2 sm:flex-1 sm:basis-0">
								<Label
									htmlFor={`embed-field-name-${index}`}
									id={`embed-field-name-${index}-label`}
									sub={`Max. ${EMBED_FIELD_NAME_MAX_LENGTH} chars`}
								>
									Field Name
								</Label>

								<MessageEditor
									emojis={emojis}
									emulateInput
									format={MESSAGE_FORMATS.title}
									id={`embed-field-name-${index}`}
									max={EMBED_FIELD_NAME_MAX_LENGTH}
									min={1}
									placeholder="Enter field name"
									placeholders={placeholders}
									required
									roles={roles}
									setValue={(name) => handleFieldChange(index, (field) => ({ ...field, name }))}
									value={field.name}
								/>
							</div>

							{/* Beside each other, the label and the switch are as tall as the row: a finger needs that much */}
							<div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-2 max-sm:[&_label]:flex max-sm:[&_label]:h-10 max-sm:[&_label]:items-center">
								<Label htmlFor={`embed-field-inline-${index}`}>Inline</Label>

								<div className="flex h-10 items-center md:h-9">
									<Toggle
										checked={field.inline}
										id={`embed-field-inline-${index}`}
										onChange={(inline) => handleFieldChange(index, (field) => ({ ...field, inline }))}
									/>
								</div>
							</div>

							<Button
								aria-label={`Remove field ${index + 1}`}
								className="ms-auto sm:ms-0"
								isIconOnly
								onPress={() => handleDeleteField(index)}
								variant="danger-soft"
							>
								<TrashBin />
							</Button>
						</div>

						<div className="flex flex-col gap-2">
							<Label
								htmlFor={`embed-field-value-${index}`}
								id={`embed-field-value-${index}-label`}
								sub={`Max. ${EMBED_FIELD_VALUE_MAX_LENGTH} chars`}
							>
								Field Value
							</Label>

							<MessageEditor
								emojis={emojis}
								format={MESSAGE_FORMATS.fieldValue}
								id={`embed-field-value-${index}`}
								max={EMBED_FIELD_VALUE_MAX_LENGTH}
								min={1}
								placeholder="Enter field value"
								placeholders={placeholders}
								required
								roles={roles}
								setValue={(value) => handleFieldChange(index, (field) => ({ ...field, value }))}
								value={field.value}
							/>
						</div>
					</div>
				</Fragment>
			))}
		</div>
	);
}

interface EmbedFieldsBuilderProps {
	readonly fields: EmbedFieldState[];
	readonly setFields: Dispatch<SetStateAction<EmbedFieldState[]>>;
	readonly emojis: Emoji[];
	readonly roles: Role[];
	readonly placeholders: MessagePlaceholder[];
}

// The key is the field's identity while the page is open, so that removing one field does not hand its editor, and
// with it its undo history, to the next: it is neither in the embed nor in a submitted name
export type EmbedFieldState = Required<NonNullable<Embed["fields"]>[number]> & { readonly key: string };
