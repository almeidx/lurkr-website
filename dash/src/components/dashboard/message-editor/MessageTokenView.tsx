import { Tooltip } from "@heroui/react";
import { chipVariants } from "@heroui/styles";
import { createContext, type PropsWithChildren, type ReactNode, use, useEffect, useState } from "react";
import type { Role } from "@/lib/guild.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { MessagePlaceholder, MessageToken } from "@/utils/message-tokens.ts";
import { loadEmojiData, useEmojiData } from "./emoji-data.ts";
import { EmojiImage, UnicodeEmoji } from "./EmojiImage.tsx";

export const MessageTokenContext = createContext<MessageTokenData>({ placeholders: [], roles: [] });

const placeholderChip = chipVariants({ color: "accent", size: "sm", variant: "soft" });

export function MessageTokenView({ token }: { readonly token: MessageToken }) {
	const { placeholders, roles } = use(MessageTokenContext);

	switch (token.type) {
		case "emoji":
			return (
				<TokenTooltip content={`:${token.name}:`}>
					<EmojiImage
						alt={`:${token.name}:`}
						animated={token.animated}
						className="inline-block size-[1.375em] object-contain align-text-bottom select-auto"
						draggable={false}
						// What Discord shows for an emoji it cannot find
						fallback={`:${token.name}:`}
						id={token.id}
					/>
				</TokenTooltip>
			);

		case "unicodeEmoji":
			return (
				<TokenTooltip content={<UnicodeEmojiName emoji={token.text} />}>
					<UnicodeEmoji
						className="inline-block size-[1.375em] object-contain align-text-bottom select-auto"
						emoji={token.text}
					/>
				</TokenTooltip>
			);

		case "role": {
			const role = roles.find((role) => role.id === token.id);
			const color = decimalRoleColorToHex(role?.color ?? 0);
			const explanation = role ? `Mentions the role ${role.name}` : "Mentions a role that is not in this server";

			return (
				<TokenTooltip content={explanation} description={explanation}>
					<span
						className="rounded-sm px-0.5 font-medium"
						style={{
							backgroundColor: `color-mix(in oklab, ${color} 20%, transparent)`,
							color: `color-mix(in oklab, ${color} 60%, var(--foreground))`,
						}}
					>
						@{role?.name ?? "unknown-role"}
					</span>
				</TokenTooltip>
			);
		}

		case "placeholder": {
			const placeholder = placeholders.find((placeholder) => placeholder.name === token.name);

			return (
				<TokenTooltip
					content={
						placeholder ? (
							<>
								<p>Replaced with: {placeholder.description}</p>
								<p className="text-muted">Example: {placeholder.example}</p>
							</>
						) : null
					}
					description={placeholder && `Replaced with: ${placeholder.description}. Example: ${placeholder.example}`}
				>
					<span className={placeholderChip.base({ className: "align-baseline font-mono text-[0.875em]" })}>
						{token.name}
					</span>
				</TokenTooltip>
			);
		}
	}
}

// The name Discord knows a standard emoji by, which is in the data the emoji picker loads: until that is there, and
// for an emoji it has no name for, the emoji itself
function UnicodeEmojiName({ emoji }: { readonly emoji: string }) {
	const name = useEmojiData().names.get(emoji);

	useEffect(loadEmojiData, []);

	return name ? `:${name}:` : emoji;
}

function TokenTooltip({ children, content, description }: TokenTooltipProps) {
	const [isOpen, setIsOpen] = useState(false);

	useEffect(() => {
		if (!isOpen) return;

		// The token cannot take focus, which is what closes a tooltip opened by a tap
		const close = () => setIsOpen(false);
		document.addEventListener("keydown", close, true);
		document.addEventListener("pointerdown", close, true);

		return () => {
			document.removeEventListener("keydown", close, true);
			document.removeEventListener("pointerdown", close, true);
		};
	}, [isOpen]);

	return (
		<Tooltip isOpen={isOpen} onOpenChange={setIsOpen}>
			<Tooltip.Trigger<"span">
				// The tooltip needs a pointer: the caret does not open it, so a screen reader gets the explanation here
				aria-description={description}
				className="inline"
				onClick={() => setIsOpen(true)}
				// Not the default button: a token is read as the text it stands for, and is not a tab stop
				render={({ role: _role, tabIndex: _tabIndex, ...props }) => <span {...props} />}
			>
				{children}
			</Tooltip.Trigger>

			<Tooltip.Content className="max-w-prose break-normal">{content}</Tooltip.Content>
		</Tooltip>
	);
}

interface TokenTooltipProps extends PropsWithChildren {
	readonly content: ReactNode;
	readonly description?: string;
}

interface MessageTokenData {
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles: readonly Role[];
}
