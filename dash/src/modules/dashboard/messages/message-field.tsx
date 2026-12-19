import { Button, Description, Link } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import RestartAlt from "~icons/gravity-ui/arrow-rotate-left";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label, labelId } from "@/components/form/label.tsx";
import { MessageEditor } from "@/modules/dashboard/messages/editor/message-editor.tsx";
import type { MessagePlaceholder } from "@/modules/dashboard/messages/message-tokens.ts";
import type { Emoji, Role } from "@/utils/discord.ts";

/**
 * The message of `field` (`string`, empty for none) that the bot posts, edited as Discord shows it, with its label,
 * the button that resets it to `defaultMessage`, and its errors.
 */
export function MessageField({
	actions,
	defaultMessage,
	docsHref,
	emojis,
	field,
	hint,
	label,
	max,
	placeholder,
	placeholders,
	roles,
	sub,
}: MessageFieldProps) {
	return (
		<div className="flex max-w-3xl flex-col gap-2">
			{/* On a phone the buttons are under the label, which would otherwise be a few words wide */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label htmlFor={field.name} id={labelId(field.name)} sub={sub}>
					{label}
				</Label>

				<div className="ms-auto flex shrink-0 gap-2">
					{actions}

					<Button className="shrink-0" onPress={() => field.handleChange(defaultMessage)} size="sm" variant="tertiary">
						Reset
						<RestartAlt />
					</Button>
				</div>
			</div>

			<MessageEditor
				{...fieldAria(field)}
				emojis={emojis}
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

			<Description>
				{hint}{" "}
				<Link className="text-xs underline" href={docsHref} rel="noopener noreferrer" target="_blank">
					Learn more
				</Link>
			</Description>
		</div>
	);
}

interface MessageFieldProps {
	/** Buttons shown before the reset button. */
	readonly actions: ReactNode;
	readonly defaultMessage: string;
	/** Where "Learn more", after the `hint`, leads. */
	readonly docsHref: string;
	readonly emojis: Emoji[];
	readonly field: AnyFieldApi;
	/** What is said under the editor, about what the message can hold. */
	readonly hint: ReactNode;
	readonly label: string;
	/** How long the message can be. The schema enforces it. */
	readonly max: number;
	readonly placeholder: string;
	readonly placeholders: MessagePlaceholder[];
	readonly roles: Role[];
	/** The note after the label, which says how long the message can be. */
	readonly sub: string;
}
