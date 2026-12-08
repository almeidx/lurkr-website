import clsx from "clsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { MessageEditor } from "@/components/dashboard/message-editor/MessageEditor.tsx";
import { SubField } from "@/components/dashboard/SubField.tsx";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { MessageFormat } from "@/utils/message-format.ts";
import type { MessagePlaceholder } from "@/utils/message-tokens.ts";

/** A text of the embed in the form field `name`, with its errors under it. */
export function EmbedMessageInput({
	className,
	emojis,
	format,
	label,
	max,
	name,
	placeholder,
	placeholders,
	roles,
	showMax = true,
}: EmbedMessageInputProps) {
	return (
		<SubField<string> name={name}>
			{(field) => (
				<div className={clsx("flex flex-col gap-2", className)}>
					<Label htmlFor={field.name} id={`${field.name}-label`} sub={showMax ? `Max. ${max} chars` : undefined}>
						{label}
					</Label>

					<MessageEditor
						{...fieldAria(field)}
						emojis={emojis}
						format={format}
						id={field.name}
						max={max}
						onBlur={field.handleBlur}
						placeholder={placeholder}
						placeholders={placeholders}
						roles={roles}
						setValue={field.handleChange}
						value={field.state.value}
					/>

					<FieldError field={field} />
				</div>
			)}
		</SubField>
	);
}

/** What the texts of an embed suggest as they are typed. */
export interface EmbedAutocomplete {
	readonly emojis: Emoji[];
	readonly placeholders: MessagePlaceholder[];
	readonly roles: Role[];
}

interface EmbedMessageInputProps {
	readonly className?: string;
	readonly emojis?: Emoji[];
	readonly format?: MessageFormat;
	readonly label: string;
	readonly max: number;
	/** The form field of the text, e.g. `xpMessageEmbed.title`. */
	readonly name: string;
	readonly placeholder: string;
	readonly placeholders: MessagePlaceholder[];
	readonly roles?: Role[];
	/** Whether the label says how long the text can be: not for a URL. */
	readonly showMax?: boolean;
}
