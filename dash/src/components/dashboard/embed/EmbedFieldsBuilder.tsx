import { Plus, TrashBin } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { type Dispatch, Fragment, type SetStateAction } from "react";
import { Separator } from "@/components/Separator.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import type { Embed, Emoji, Role } from "@/lib/guild.ts";
import { EMBED_FIELD_NAME_MAX_LENGTH, EMBED_FIELD_VALUE_MAX_LENGTH, MAX_EMBED_FIELDS } from "@/utils/embed-limits.ts";
import { Input } from "../Input.tsx";
import { Label } from "../Label.tsx";
import { type PlaceholderValue, Textarea } from "../Textarea.tsx";

export function EmbedFieldsBuilder({ fields, setFields, emojis, roles, placeholders }: EmbedFieldsBuilderProps) {
	function handleAddNewField() {
		if (fields.length >= MAX_EMBED_FIELDS) {
			return;
		}

		setFields((prevState) => [...prevState, { inline: false, name: "", value: "" }]);
	}

	function handleFieldChange(index: number, update: (field: NonNullableFields[number]) => NonNullableFields[number]) {
		setFields((prevState) => prevState.map((field, i) => (i === index ? update(field) : field)));
	}

	function handleDeleteField(index: number) {
		setFields((prevState) => prevState.filter((_, i) => i !== index));
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label small sub={`Max. ${MAX_EMBED_FIELDS}`}>
					Fields
				</Label>

				<Button isDisabled={fields.length >= MAX_EMBED_FIELDS} onPress={handleAddNewField} size="sm" variant="tertiary">
					<Plus />
					Add new field
				</Button>
			</div>

			{fields.map((field, index) => (
				<Fragment
					// oxlint-disable-next-line react/no-array-index-key -- fields have no unique identifier
					key={`field-${index}`}
				>
					{index === 0 ? null : <Separator variant="secondary" />}

					<div className="flex flex-col gap-4">
						<div className="flex items-end gap-4">
							<div className="flex min-w-0 flex-1 flex-col gap-2">
								<Label htmlFor={`embed-field-name-${index}`} small sub={`Max. ${EMBED_FIELD_NAME_MAX_LENGTH} chars`}>
									Field Name
								</Label>

								<Input
									className="min-w-0!"
									id={`embed-field-name-${index}`}
									maxLength={EMBED_FIELD_NAME_MAX_LENGTH}
									min={1}
									onChange={(event) => handleFieldChange(index, (field) => ({ ...field, name: event.target.value }))}
									placeholder="Enter field name"
									required
									value={field.name}
								/>
							</div>

							<div className="flex flex-col gap-2">
								<Label htmlFor={`embed-field-inline-${index}`} small>
									Inline
								</Label>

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
								isIconOnly
								onPress={() => handleDeleteField(index)}
								variant="danger-soft"
							>
								<TrashBin />
							</Button>
						</div>

						<div className="flex flex-col gap-2">
							<Label htmlFor={`embed-field-value-${index}`} small sub={`Max. ${EMBED_FIELD_VALUE_MAX_LENGTH} chars`}>
								Field Value
							</Label>

							<Textarea
								emojis={emojis}
								id={`embed-field-value-${index}`}
								max={EMBED_FIELD_VALUE_MAX_LENGTH}
								min={1}
								placeholder="Enter field value"
								placeholders={placeholders}
								required
								roles={roles}
								setValue={(value) =>
									handleFieldChange(index, (field) => ({
										...field,
										value: typeof value === "function" ? value(field.value) : value,
									}))
								}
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
	readonly fields: NonNullableFields;
	readonly setFields: Dispatch<SetStateAction<NonNullableFields>>;
	readonly emojis: Emoji[];
	readonly roles: Role[];
	readonly placeholders: PlaceholderValue[];
}

type NonNullableFields = Required<NonNullable<Embed["fields"]>[number]>[];
