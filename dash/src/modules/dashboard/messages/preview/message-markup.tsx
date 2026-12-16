import { NodeList, type RendererProps, type Renderers } from "@discord/markdown-react";
import { init, parse } from "@discord/markdown-wasm";
import {
	createContext,
	type KeyboardEvent,
	type MouseEvent,
	type PropsWithChildren,
	type ReactNode,
	use,
	useState,
} from "react";
import { ExternalLink } from "@/components/external-link.tsx";
import { EmojiImage, INLINE_EMOJI_CLASS_NAME, UnicodeEmoji } from "@/modules/dashboard/messages/editor/emoji-image.tsx";
import { isJumbo, type MarkupFormat, messageSyntax } from "@/modules/dashboard/messages/preview/message-syntax.ts";
import type { User } from "@/modules/session/api-types.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { Channel, Role } from "@/utils/discord.ts";
import { Time } from "@/utils/time.ts";

// Discord's parser is WebAssembly, fetched as this module loads: false where it cannot run, and the text is not parsed
// oxlint-disable-next-line unicorn/prefer-top-level-await -- with one, the bundler splits the whole client into a few hundred chunks
export const markdownReady = loadMarkdown();

export const MessagePreviewContext = createContext<MessageMentions>({ channels: [], roles: [], user: null });

const MENTION = "rounded-[3px] px-0.5 font-medium";
const DEFAULT_MENTION = `${MENTION} bg-(--discord-mention-background) text-(--discord-mention)`;
const EMOJI = `${INLINE_EMOJI_CLASS_NAME} [[data-jumbo]_&]:size-12`;
const HEADING = "mt-2 mb-1 leading-[1.375] font-bold text-(--discord-strong) first:mt-0";
const HEADING_SIZES = ["text-[1.5em]", "text-[1.25em]", ""];
const LIST = "mt-1 ml-4 list-outside";

// Discord's styles of a timestamp, `f` when it has none
const TIMESTAMP_STYLES: Readonly<Record<string, Intl.DateTimeFormatOptions>> = {
	d: { dateStyle: "short" },
	D: { dateStyle: "long" },
	f: { dateStyle: "long", timeStyle: "short" },
	F: { dateStyle: "full", timeStyle: "short" },
	t: { timeStyle: "short" },
	T: { timeStyle: "medium" },
};

const RENDERERS: Renderers = {
	bold: ({ children }) => <strong>{children}</strong>,
	code: ({ children }) => (
		<code className="rounded-sm bg-(--discord-code) px-[0.2em] py-[0.1em] font-mono text-[0.85em]">{children}</code>
	),
	code_block: ({ content }) => (
		<pre className="mt-1.5 rounded-sm border border-(--discord-rule) bg-(--discord-code) p-2 font-mono text-[0.875em] leading-[1.3] whitespace-pre-wrap">
			<code>{content.trimEnd()}</code>
		</pre>
	),
	emoji: Emoji,
	empty: () => <br />,
	// Not headings to the page: its outline is not that of the message
	heading: ({ children, level }) => <div className={`${HEADING} ${HEADING_SIZES[level - 1]}`}>{children}</div>,
	italic: ({ children }) => <em>{children}</em>,
	link: ({ children, url }) => (
		<ExternalLink className="text-(--discord-link) hover:underline" href={url}>
			{children}
		</ExternalLink>
	),
	list: ({ children, type, value }) =>
		type === "ordered" ? (
			<ol className={`${LIST} list-decimal`} start={value}>
				{children}
			</ol>
		) : (
			<ul className={`${LIST} list-disc [&_ul]:list-[circle]`}>{children}</ul>
		),
	listItem: ({ children }) => <li>{children}</li>,
	mention: Mention,
	paragraph: ({ children }) => <div>{children}</div>,
	quote: ({ children }) => <blockquote className="border-l-4 border-(--discord-rule) pr-2 pl-3">{children}</blockquote>,
	spoiler: Spoiler,
	strikethrough: ({ children }) => <s>{children}</s>,
	subtext: ({ children }) => <small className="block text-[0.8125em] text-(--discord-muted)">{children}</small>,
	text: ({ children }): ReactNode => children,
	timestamp: ({ style, value }) => {
		const date = new Date(Number(value) * Time.Seconds);

		// A time further than a date can hold is left as written
		if (Number.isNaN(date.getTime())) {
			return `<t:${value}${style ? `:${style}` : ""}>`;
		}

		return (
			<span className="rounded-[3px] bg-(--discord-code) px-0.5">
				{style === "R"
					? dateToRelativeTimeAgo(date, "en")
					: date.toLocaleString("en", TIMESTAMP_STYLES[style ?? "f"] ?? TIMESTAMP_STYLES.f)}
			</span>
		);
	},
	underline: ({ children }) => <u>{children}</u>,
};

export function MessageMarkup({ format, jumbo = false, text }: MessageMarkupProps): ReactNode {
	if (!use(markdownReady)) return text;

	const blocks = parse(text, messageSyntax(format));
	const nodes = <NodeList nodes={blocks} renderers={RENDERERS} />;

	return jumbo && isJumbo(blocks) ? <div data-jumbo>{nodes}</div> : nodes;
}

async function loadMarkdown() {
	try {
		await init();
		return true;
	} catch {
		return false;
	}
}

function Emoji(emoji: RendererProps["emoji"]) {
	if (emoji.type === "unicode") return <UnicodeEmoji className={EMOJI} emoji={emoji.value} />;

	const { animated, id, name } = emoji.value;

	return (
		<EmojiImage
			alt={`:${name}:`}
			animated={animated}
			className={EMOJI}
			draggable={false}
			fallback={`:${name}:`}
			id={String(id)}
		/>
	);
}

function Mention(mention: RendererProps["mention"]) {
	const { channels, roles, user } = use(MessagePreviewContext);

	// The only mentions the parser is asked for
	if (mention.type !== "channel" && mention.type !== "role" && mention.type !== "user") return null;

	const id = String(mention.value);

	if (mention.type === "channel") {
		return <span className={DEFAULT_MENTION}>#{channels.find((channel) => channel.id === id)?.name ?? "unknown"}</span>;
	}

	if (mention.type === "role") {
		const role = roles.find((role) => role.id === id);
		// A role without a colour is mentioned in Discord's own. A colour the background would hide, as white in the light
		// theme, is brought to the lightness the theme can show.
		const color = role?.color
			? `oklab(from ${decimalRoleColorToHex(role.color)} clamp(var(--discord-role-darkest), l, var(--discord-role-lightest)) a b)`
			: null;

		return (
			<span
				className={color ? MENTION : DEFAULT_MENTION}
				style={color ? { backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`, color } : undefined}
			>
				@{role?.name ?? "unknown-role"}
			</span>
		);
	}

	// The one user the preview knows is the signed-in one, whom `{user}` mentions: any other mention is left as written
	return id === user?.id ? <span className={DEFAULT_MENTION}>@{user.globalName ?? user.username}</span> : `<@${id}>`;
}

function Spoiler({ children }: PropsWithChildren) {
	const [isRevealed, setIsRevealed] = useState(false);

	if (isRevealed) {
		return (
			// Still focusable: opened by keyboard, it keeps the focus, which a dialog must not lose
			<span className="rounded-sm bg-(--discord-rule)/40 outline-none" tabIndex={-1}>
				{children}
			</span>
		);
	}

	function reveal(event: KeyboardEvent | MouseEvent) {
		// A spoiler in a title that is a link does not follow the link
		event.preventDefault();
		setIsRevealed(true);
	}

	return (
		<span
			aria-expanded={false}
			aria-label="Spoiler"
			className="cursor-pointer rounded-sm bg-(--discord-spoiler)"
			onClick={reveal}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") reveal(event);
			}}
			// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<button>` does not wrap as the text it hides does
			role="button"
			tabIndex={0}
		>
			<span className="invisible">{children}</span>
		</span>
	);
}

interface MessageMarkupProps {
	readonly format: MarkupFormat;
	// Whether a text that is only emojis shows them large, as a message does and an embed does not
	readonly jumbo?: boolean;
	readonly text: string;
}

interface MessageMentions {
	readonly channels: readonly Channel[];
	readonly roles: readonly Role[];
	readonly user: User | null;
}
