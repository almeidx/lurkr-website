import { Button } from "@heroui/react";
import { Fragment } from "react";
import Plus from "~icons/gravity-ui/plus";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { Toggle } from "@/components/form/toggle.tsx";
import { Separator } from "@/components/separator.tsx";
import { type EmbedAutocomplete, EmbedMessageInput } from "@/modules/dashboard/messages/embed/embed-inputs.tsx";
import {
	EMBED_FIELD_NAME_MAX_LENGTH,
	EMBED_FIELD_VALUE_MAX_LENGTH,
	MAX_EMBED_FIELDS,
} from "@/modules/dashboard/messages/embed/embed-limits.ts";
import { type EmbedFieldValues, newEmbedField } from "@/modules/dashboard/messages/embed/embed-values.ts";
import { MESSAGE_FORMATS } from "@/modules/dashboard/messages/message-format.ts";

/** Edits the fields of an embed, in the form field `name` (`EmbedFieldValues[]`). */
export function EmbedFieldsBuilder({ emojis, name, placeholders, roles }: EmbedFieldsBuilderProps) {
	return (
		<SubField<EmbedFieldValues[]> mode="array" name={name}>
			{(fields) => (
				<div className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<Label sub={`Max. ${MAX_EMBED_FIELDS}`}>Fields</Label>

						<Button
							isDisabled={fields.state.value.length >= MAX_EMBED_FIELDS}
							onPress={() => fields.pushValue(newEmbedField())}
							size="sm"
							variant="tertiary"
						>
							<Plus />
							Add new field
						</Button>
					</div>

					<FieldError field={fields} />

					{fields.state.value.map(({ key }, index) => (
						<Fragment key={key}>
							{index === 0 ? null : <Separator />}

							<div className="flex flex-col gap-4">
								<div className="flex flex-wrap items-start gap-x-4 gap-y-2">
									<EmbedMessageInput
										className="min-w-0 basis-full sm:flex-1 sm:basis-0"
										emojis={emojis}
										format={MESSAGE_FORMATS.title}
										label="Field Name"
										max={EMBED_FIELD_NAME_MAX_LENGTH}
										name={`${name}[${index}].name`}
										placeholder="Enter field name"
										placeholders={placeholders}
									/>

									<SubField<boolean> name={`${name}[${index}].inline`}>
										{(inline) => (
											// On a phone the label and the switch are as tall as the row: a finger needs that much
											<div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-2 max-sm:[&_label]:flex max-sm:[&_label]:h-10 max-sm:[&_label]:items-center">
												<Label htmlFor={inline.name}>Inline</Label>

												<div className="flex h-10 items-center md:h-9">
													<Toggle checked={inline.state.value} id={inline.name} onChange={inline.handleChange} />
												</div>
											</div>
										)}
									</SubField>
									{/* Level with the name's input, below its label (`mt-7`), and still there when an error shows under it */}
									<Button
										aria-label={`Remove field ${index + 1}`}
										className="ms-auto sm:ms-0 sm:mt-7"
										isIconOnly
										onPress={() => fields.removeValue(index)}
										variant="danger-soft"
									>
										<TrashBin />
									</Button>
								</div>

								<EmbedMessageInput
									emojis={emojis}
									format={MESSAGE_FORMATS.fieldValue}
									label="Field Value"
									max={EMBED_FIELD_VALUE_MAX_LENGTH}
									name={`${name}[${index}].value`}
									placeholder="Enter field value"
									placeholders={placeholders}
									roles={roles}
								/>
							</div>
						</Fragment>
					))}
				</div>
			)}
		</SubField>
	);
}

interface EmbedFieldsBuilderProps extends EmbedAutocomplete {
	/** The form field of the embed's fields, e.g. `xpMessageEmbed.fields`. */
	readonly name: string;
}
