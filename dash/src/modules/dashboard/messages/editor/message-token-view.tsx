import { Tooltip } from "@heroui/react";
import { chipVariants } from "@heroui/styles";
import { useSelector } from "@tanstack/react-store";
import { createContext, type PropsWithChildren, type ReactNode, use, useEffect, useId, useState } from "react";
import { emojiStore, loadEmojiData } from "@/modules/dashboard/messages/editor/emoji-data.ts";
import { EmojiImage, INLINE_EMOJI_CLASS_NAME, UnicodeEmoji } from "@/modules/dashboard/messages/emoji-image.tsx";
import type { MessagePlaceholder, MessageToken } from "@/modules/dashboard/messages/message-tokens.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { Role } from "@/utils/discord.ts";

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
						className={`${INLINE_EMOJI_CLASS_NAME} select-auto`}
						draggable={false}
						fallback={`:${token.name}:`}
						id={token.id}
					/>
				</TokenTooltip>
			);

		case "unicodeEmoji":
			return (
				<TokenTooltip content={<UnicodeEmojiName emoji={token.text} />}>
					<UnicodeEmoji className={`${INLINE_EMOJI_CLASS_NAME} select-auto`} emoji={token.text} />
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

function UnicodeEmojiName({ emoji }: { readonly emoji: string }) {
	const name = useSelector(emojiStore, (state) => state.names.get(emoji));

	useEffect(loadEmojiData, []);

	return name ? `:${name}:` : emoji;
}

function TokenTooltip({ children, content, description }: TokenTooltipProps) {
	const id = useId();
	const [isOpen, setIsOpen] = useState(false);

	useEffect(() => {
		if (!isOpen) return;

		// The token cannot take focus, which is what closes a tooltip opened by a tap
		const close = () => setIsOpen(false);
		const closeOnOutsidePress = (event: PointerEvent) => {
			if (!(event.target instanceof Element && event.target.closest(`[data-token-tooltip="${id}"]`))) close();
		};
		document.addEventListener("keydown", close, true);
		document.addEventListener("pointerdown", closeOnOutsidePress, true);

		return () => {
			document.removeEventListener("keydown", close, true);
			document.removeEventListener("pointerdown", closeOnOutsidePress, true);
		};
	}, [id, isOpen]);

	return (
		<Tooltip isOpen={isOpen} onOpenChange={setIsOpen}>
			<Tooltip.Trigger<"span">
				// The caret does not open the tooltip: a screen reader gets the explanation here
				aria-description={description}
				className="inline"
				data-token-tooltip={id}
				// A mouse's press has already closed what its hover opened, so its click normally opens it again
				onClick={() => setIsOpen((isOpen) => !isOpen)}
				// Not the default button: a token is read as text, and is not a tab stop
				render={({ onPointerDown, role: _role, tabIndex: _tabIndex, ...props }) => (
					<span
						{...props}
						onPointerDown={(event) => {
							// React Aria closes the tooltip on a press. A tap would then find it closed, and open it again.
							if (event.pointerType !== "touch") onPointerDown?.(event);
						}}
					/>
				)}
			>
				{children}
			</Tooltip.Trigger>

			<Tooltip.Content className="max-w-prose">{content}</Tooltip.Content>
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
