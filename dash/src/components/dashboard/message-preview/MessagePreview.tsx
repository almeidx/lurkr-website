import { type PropsWithChildren, use, useId } from "react";
import logoSmallImg from "@/assets/logo-small.webp";
import type { Embed } from "@/lib/guild.ts";
import { renderEmbed } from "@/utils/embed-preview.ts";
import { MESSAGE_FORMATS } from "@/utils/message-format.ts";
import { renderTemplate, type TemplateView } from "@/utils/message-template.ts";
import { Input } from "../Input.tsx";
import { Label } from "../Label.tsx";
import { EmbedPreview } from "./EmbedPreview.tsx";
import { markdownReady, MessageMarkup, type MessageMentions, MessagePreviewContext } from "./MessageMarkup.tsx";

// What the bot posts for the templates, with `view` as the values of their placeholders and their controls as children
export function MessagePreview({ channels, children, content, embed, roles, user, view }: MessagePreviewProps) {
	const hasMarkdown = use(markdownReady);
	const text = renderTemplate(content, view).trim();
	const card = embed ? renderEmbed(embed, view) : null;

	return (
		<div className="flex flex-col gap-4">
			{children}

			{hasMarkdown ? null : (
				<p className="text-sm text-warning" role="alert">
					Discord's formatting could not be loaded: the text is shown as it is written.
				</p>
			)}

			<div className="message-preview @container rounded-2xl border border-border bg-(--discord-background) p-3 text-(--discord-text) sm:p-4">
				{text || card ? (
					// Narrow, the avatar is small and beside the name, so that the message has the whole width
					<div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 @sm:items-start @sm:gap-x-4">
						<img
							alt="Lurkr's avatar"
							className="size-6 rounded-full @sm:row-span-2 @sm:size-10"
							height={40}
							src={logoSmallImg}
							width={40}
						/>

						<div className="flex items-center gap-1.5 leading-[1.375rem]">
							<span className="font-medium text-(--discord-strong)">Lurkr</span>
							<span className="rounded-sm bg-blurple px-1 text-[0.625rem] leading-[0.9375rem] font-semibold text-white">
								APP
							</span>
						</div>

						<div className="col-span-2 @sm:col-span-1 @sm:col-start-2">
							<MessagePreviewContext value={{ channels, roles, user }}>
								{text ? (
									<div className="leading-[1.375rem] [overflow-wrap:anywhere] whitespace-pre-wrap">
										<MessageMarkup format={MESSAGE_FORMATS.content} jumbo text={text} />
									</div>
								) : null}

								{card ? <EmbedPreview embed={card} /> : null}
							</MessagePreviewContext>
						</div>
					</div>
				) : (
					<p className="text-sm text-(--discord-muted)">
						Nothing is posted: there is no message{embed === undefined ? "" : " or embed"} for these example values.
					</p>
				)}
			</div>
		</div>
	);
}

export function PreviewSample({ label, setValue, value }: PreviewSampleProps) {
	const id = useId();

	return (
		<div className="flex items-center gap-2">
			<Label htmlFor={id}>{label}</Label>

			<Input className="w-24 min-w-0" id={id} min={1} onChange={setValue} placeholder="1" type="number" value={value} />
		</div>
	);
}

interface MessagePreviewProps extends PropsWithChildren, MessageMentions {
	readonly content: string;
	// Left out where the message has no embed
	readonly embed?: Embed | null;
	readonly view: TemplateView;
}

interface PreviewSampleProps {
	readonly label: string;
	readonly setValue: (value: string) => void;
	readonly value: string;
}
