import { Button, Description } from "@heroui/react";
import clsx from "clsx";
import { type PropsWithChildren, useDeferredValue, useId, useState } from "react";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import logoSmallImg from "@/assets/logo-small.webp";
import type { Embed } from "@/lib/guild.ts";
import { renderEmbed } from "@/utils/embed-preview.ts";
import { MESSAGE_FORMATS } from "@/utils/message-format.ts";
import { renderTemplate, type TemplateView } from "@/utils/message-template.ts";
import { Input } from "../Input.tsx";
import { Label } from "../Label.tsx";
import { EmbedPreview } from "./EmbedPreview.tsx";
import { MessageMarkup, type MessageMentions, MessagePreviewContext } from "./MessageMarkup.tsx";

// What the bot posts for the templates, with `view` as the values of their placeholders and their controls as children
export function MessagePreview({ children, className, content, embed, roles, user, view }: MessagePreviewProps) {
	const id = useId();
	const [isOpen, setIsOpen] = useState(true);
	// Typing comes first: the preview follows when there is time
	const deferredContent = useDeferredValue(content);
	const deferredEmbed = useDeferredValue(embed);
	const deferredView = useDeferredValue(view);

	const text = renderTemplate(deferredContent, deferredView).trim();
	const card = deferredEmbed ? renderEmbed(deferredEmbed, deferredView) : null;

	return (
		<section
			aria-labelledby={`${id}-title`}
			className={clsx("flex flex-col gap-3 self-start xl:sticky xl:top-20", className)}
		>
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<div className="flex flex-col">
					<div className="flex items-center gap-1">
						<h4 className="text-sm font-medium" id={`${id}-title`}>
							Preview
						</h4>

						<Button
							aria-controls={`${id}-message`}
							aria-expanded={isOpen}
							aria-label={isOpen ? "Hide the preview" : "Show the preview"}
							className="xl:hidden"
							isIconOnly
							onPress={() => setIsOpen(!isOpen)}
							size="sm"
							variant="ghost"
						>
							<ChevronDown className={clsx("transition-transform", isOpen && "rotate-180")} />
						</Button>
					</div>

					<Description>With example values</Description>
				</div>

				<div className={clsx(!isOpen && "max-xl:hidden")}>{children}</div>
			</div>

			{/* One height above the embed builder while there is an embed: typing in the builder then moves nothing */}
			<div
				className={clsx(
					"message-preview @container overflow-y-auto rounded-2xl border border-border bg-(--discord-background) p-3 text-(--discord-text) sm:p-4 xl:max-h-[calc(100dvh-11rem)]",
					card ? "max-xl:h-80" : "max-xl:max-h-80",
					!isOpen && "max-xl:hidden",
				)}
				id={`${id}-message`}
			>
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
							<MessagePreviewContext value={{ roles, user }}>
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
		</section>
	);
}

// Not a field of the form the preview is in: it is not submitted, and Enter in it does not save
export function PreviewSample({ label, setValue, value }: PreviewSampleProps) {
	const id = useId();

	return (
		<div className="flex items-center gap-2">
			<Label htmlFor={id}>{label}</Label>

			<Input
				className="w-24 min-w-0"
				form=""
				id={id}
				min={1}
				name={null}
				onChange={(event) => setValue(event.target.value)}
				placeholder="1"
				type="number"
				value={value}
			/>
		</div>
	);
}

interface MessagePreviewProps extends PropsWithChildren, MessageMentions {
	readonly className?: string;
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
