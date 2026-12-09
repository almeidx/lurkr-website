import clsx from "clsx";
import {
	createContext,
	Fragment,
	type KeyboardEvent,
	type MouseEvent,
	type PropsWithChildren,
	type ReactNode,
	use,
	useState,
} from "react";
import { ExternalLink } from "@/components/ExternalLink.tsx";
import type { Role } from "@/lib/guild.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { MessageFormat } from "@/utils/message-format.ts";
import { CODE, MarkdownStyle } from "@/utils/message-markdown.ts";
import { type MessageToken, parseMessage } from "@/utils/message-tokens.ts";
import { isJumbo, type MessageNode, messageTree } from "@/utils/message-tree.ts";
import { EmojiImage, UnicodeEmoji } from "../message-editor/EmojiImage.tsx";

export const MessagePreviewContext = createContext<MessageMentions>({ roles: [], user: { id: "", name: "" } });

// The bot has replaced every placeholder by the time Discord renders the text
const NO_PLACEHOLDERS: ReadonlySet<string> = new Set();

const USER_MENTION = /(<@!?\d+>)/;
const MENTION = "rounded-[3px] px-0.5 font-medium";
const DEFAULT_MENTION = `${MENTION} bg-(--discord-mention-background) text-(--discord-mention)`;
const EMOJI = "inline-block size-[1.375em] object-contain align-text-bottom";
const HEADING = "mt-2 mb-1 leading-[1.375] font-bold text-(--discord-strong) first:mt-0";

export function MessageMarkup({ format, jumbo = false, text }: MessageMarkupProps): ReactNode {
	const { roles, user } = use(MessagePreviewContext);
	const nodes = messageTree(parseMessage(text, NO_PLACEHOLDERS, format), format.markdown);

	return renderNodes(nodes, { hasMentions: format.roles, isLarge: jumbo && isJumbo(nodes), roles, user });
}

// Elements and not components: a long message is thousands of them, rendered again for every key
function renderNodes(nodes: readonly MessageNode[], options: RenderOptions): ReactNode[] {
	return nodes.map((node, key): ReactNode => {
		switch (node.type) {
			case "text":
				return options.hasMentions ? renderUserMentions(node.text, key, options.user) : node.text;

			case "token":
				return renderToken(node.token, key, options);

			case "span":
				return renderSpan(node, key, options);
		}
	});
}

function renderSpan(node: Extract<MessageNode, { type: "span" }>, key: number, options: RenderOptions): ReactNode {
	// Discord shows a mention inside code as it is written
	const children = renderNodes(node.children, node.style & CODE ? { ...options, hasMentions: false } : options);

	switch (node.style) {
		case MarkdownStyle.bold:
			return <strong key={key}>{children}</strong>;

		case MarkdownStyle.italic:
			return <em key={key}>{children}</em>;

		case MarkdownStyle.underline:
			return <u key={key}>{children}</u>;

		case MarkdownStyle.strikethrough:
			return <s key={key}>{children}</s>;

		case MarkdownStyle.code:
			return (
				<code className="rounded-sm bg-(--discord-code) px-[0.2em] py-[0.1em] font-mono text-[0.85em]" key={key}>
					{children}
				</code>
			);

		case MarkdownStyle.codeBlock:
			return (
				<pre
					className="mt-1.5 rounded-sm border border-(--discord-rule) bg-(--discord-code) p-2 font-mono text-[0.875em] leading-[1.3] whitespace-pre-wrap"
					key={key}
				>
					<code>{children}</code>
				</pre>
			);

		case MarkdownStyle.spoiler:
			return <Spoiler key={key}>{children}</Spoiler>;

		// Not headings to the page: its outline is not that of the message
		case MarkdownStyle.heading1:
			return (
				<div className={clsx(HEADING, "text-[1.5em]")} key={key}>
					{children}
				</div>
			);

		case MarkdownStyle.heading2:
			return (
				<div className={clsx(HEADING, "text-[1.25em]")} key={key}>
					{children}
				</div>
			);

		case MarkdownStyle.heading3:
			return (
				<div className={HEADING} key={key}>
					{children}
				</div>
			);

		case MarkdownStyle.subtext:
			return (
				<small className="block text-[0.8125em] text-(--discord-muted)" key={key}>
					{children}
				</small>
			);

		case MarkdownStyle.quote:
			return (
				<blockquote className="border-l-4 border-(--discord-rule) pr-2 pl-3" key={key}>
					{children}
				</blockquote>
			);

		case MarkdownStyle.link:
			return (
				<ExternalLink className="text-(--discord-link) hover:underline" href={node.href} key={key}>
					{children}
				</ExternalLink>
			);

		default:
			return children;
	}
}

function renderToken(token: MessageToken, key: number, { isLarge, roles }: RenderOptions): ReactNode {
	const emoji = isLarge ? "inline-block size-12 object-contain align-text-bottom" : EMOJI;

	switch (token.type) {
		case "emoji":
			return (
				<EmojiImage
					alt={`:${token.name}:`}
					animated={token.animated}
					className={emoji}
					draggable={false}
					fallback={`:${token.name}:`}
					id={token.id}
					key={key}
				/>
			);

		case "unicodeEmoji":
			return <UnicodeEmoji className={emoji} emoji={token.text} key={key} />;

		case "role": {
			const role = roles.find((role) => role.id === token.id);
			// A role without a colour is mentioned in Discord's own
			const color = role?.color ? decimalRoleColorToHex(role.color) : null;

			return (
				<span
					className={color ? MENTION : DEFAULT_MENTION}
					key={key}
					style={color ? { backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`, color } : undefined}
				>
					@{role?.name ?? "unknown-role"}
				</span>
			);
		}

		case "placeholder":
			return token.name;
	}
}

// The one user the preview knows is the example one, whom `{user}` mentions: any other mention is left as written
function renderUserMentions(text: string, key: number, user: MessageMentions["user"]): ReactNode {
	if (!text.includes("<@")) return text;

	return (
		<Fragment key={key}>
			{text.split(USER_MENTION).map((part, index) =>
				part === `<@${user.id}>` || part === `<@!${user.id}>` ? (
					// oxlint-disable-next-line react/no-array-index-key -- the parts of a text have no identity but their place
					<span className={DEFAULT_MENTION} key={index}>
						@{user.name}
					</span>
				) : (
					part
				),
			)}
		</Fragment>
	);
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
	readonly format: MessageFormat;
	// Whether a text that is only emojis shows them large, as a message does and an embed does not
	readonly jumbo?: boolean;
	readonly text: string;
}

interface RenderOptions extends MessageMentions {
	readonly hasMentions: boolean;
	readonly isLarge: boolean;
}

export interface MessageMentions {
	readonly roles: readonly Role[];
	readonly user: { readonly id: string; readonly name: string };
}
