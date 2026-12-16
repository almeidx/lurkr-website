import clsx from "clsx";
import { type CSSProperties, type ReactNode, useState } from "react";
import Picture from "~icons/gravity-ui/picture";
import { ExternalLink } from "@/components/external-link.tsx";
import { reportEarlierFailure } from "@/components/image-with-fallback.tsx";
import { IMAGE_ORIGINS } from "@/lib/site.ts";
import type { Embed } from "@/modules/dashboard/api-types.ts";
import { MESSAGE_FORMATS } from "@/modules/dashboard/messages/message-format.ts";
import { fieldColumns } from "@/modules/dashboard/messages/preview/field-columns.ts";
import { MessageMarkup } from "@/modules/dashboard/messages/preview/message-markup.tsx";
import { decimalColorToHex } from "@/utils/decimal-to-hex-color.ts";

const TEXT = "whitespace-pre-wrap [overflow-wrap:anywhere]";

// An embed as the bot sends it: nothing is cut or left out here
export function EmbedPreview({ embed }: { readonly embed: Embed }) {
	const { author, fields = [], footer } = embed;
	const columns = fieldColumns(fields);

	return (
		<div
			className="mt-2 grid max-w-[516px] grid-cols-[minmax(0,1fr)_auto] rounded-sm border-l-4 border-(--discord-code) bg-(--discord-embed) pt-2 pr-4 pb-4 pl-3 text-sm leading-[1.125rem]"
			style={typeof embed.color === "number" ? { borderLeftColor: decimalColorToHex(embed.color) } : undefined}
		>
			{author ? (
				<div className="col-start-1 mt-2 flex items-center gap-2 font-semibold text-(--discord-strong)">
					<EmbedImage alt="Author icon" className="size-6 shrink-0 rounded-full" src={author.icon_url} />

					<span className={TEXT}>
						<Linked href={author.url}>{author.name}</Linked>
					</span>
				</div>
			) : null}

			{embed.title ? (
				<div
					className={clsx(
						TEXT,
						"col-start-1 mt-2 text-base leading-[1.375rem] font-semibold",
						embed.url ? "text-(--discord-link)" : "text-(--discord-strong)",
					)}
				>
					<Linked href={embed.url}>
						<MessageMarkup format={MESSAGE_FORMATS.title} text={embed.title} />
					</Linked>
				</div>
			) : null}

			{embed.description ? (
				<div className={clsx(TEXT, "col-start-1 mt-2")}>
					<MessageMarkup format={MESSAGE_FORMATS.content} text={embed.description} />
				</div>
			) : null}

			{fields.length > 0 ? (
				<div className="col-start-1 mt-2 grid grid-cols-12 gap-2">
					{fields.map((field, index) => (
						// Discord's phone apps ignore `inline` and give every field a row
						<div
							className={clsx(TEXT, "col-span-full min-w-0 sm:col-(--column)")}
							// oxlint-disable-next-line react/no-array-index-key -- the fields have no identity but their place
							key={index}
							style={{ "--column": columns[index] } as CSSProperties}
						>
							<div className="mb-0.5 font-semibold text-(--discord-strong)">
								<MessageMarkup format={MESSAGE_FORMATS.title} text={field.name} />
							</div>

							<MessageMarkup format={MESSAGE_FORMATS.fieldValue} text={field.value} />
						</div>
					))}
				</div>
			) : null}

			<EmbedImage
				alt="Image"
				className="col-start-1 mt-4 max-h-[300px] max-w-full rounded-sm"
				isLabelled
				src={embed.image?.url}
			/>

			{/* A box of the size Discord fits a thumbnail in: its place is taken before it loads */}
			<EmbedImage
				alt="Thumbnail"
				className="col-start-2 row-span-5 row-start-1 mt-2 ml-4 size-20 rounded-sm object-contain object-top-right"
				src={embed.thumbnail?.url}
			/>

			{footer ? (
				<div className="col-span-2 mt-2 flex items-center gap-2 text-xs font-medium">
					<EmbedImage alt="Footer icon" className="size-5 shrink-0 rounded-full" src={footer.icon_url} />
					<span className={TEXT}>{footer.text}</span>
				</div>
			) : null}
		</div>
	);
}

function Linked({ children, href }: { readonly children: ReactNode; readonly href: string | undefined }): ReactNode {
	return href ? (
		<ExternalLink className="hover:underline" href={href}>
			{children}
		</ExternalLink>
	) : (
		children
	);
}

// As in Discord, an image that fails is not shown. A box stands for one the content security policy would block.
function EmbedImage({ alt, className, isLabelled = false, src }: EmbedImageProps) {
	const [failed, setFailed] = useState<string>();

	if (!src || failed === src) return null;

	// Parsed, as the browser checks it against the policy: the host in any case, with or without its default port
	const { host, origin } = new URL(src);

	if (!IMAGE_ORIGINS.includes(origin)) {
		const label = `${alt} from ${host}, not loaded in the preview`;

		return (
			<span
				className={clsx(
					className,
					"flex items-center justify-center gap-2 bg-(--discord-code) text-(--discord-muted)",
					isLabelled && "p-4",
				)}
				title={label}
			>
				<Picture aria-hidden className="size-1/2 max-h-5 max-w-5 shrink-0" />
				<span className={isLabelled ? undefined : "sr-only"}>{label}</span>
			</span>
		);
	}

	return <img alt={alt} className={className} onError={() => setFailed(src)} ref={reportEarlierFailure} src={src} />;
}

interface EmbedImageProps {
	readonly alt: string;
	readonly className: string;
	// Whether the box that stands for an image that is not loaded has room to say so
	readonly isLabelled?: boolean;
	readonly src: string | undefined;
}
