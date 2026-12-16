import { type ComponentProps, type ReactElement, useState } from "react";
import { twemojiUrl } from "@/modules/dashboard/messages/emoji-sequences.ts";
import { emojiImage } from "@/utils/discord-cdn.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export function EmojiImage({ alt, animated, fallback, id, ...props }: EmojiImageProps) {
	const src = emojiImage(id, animated);
	const [failed, setFailed] = useState<string>();

	return failed === src ? fallback : <img {...props} alt={alt} onError={() => setFailed(src)} src={src} />;
}

export function UnicodeEmoji({ emoji, ...props }: UnicodeEmojiProps) {
	const [failed, setFailed] = useState<string>();

	return failed === emoji ? (
		emoji
	) : (
		<img
			{...props}
			alt={emoji}
			draggable={false}
			onError={() => setFailed(emoji)}
			referrerPolicy="no-referrer"
			src={twemojiUrl(emoji)}
		/>
	);
}

type ImageProps = Omit<ComponentProps<"img">, "alt" | "id" | "onError" | "src">;

interface EmojiImageProps extends ImageProps {
	readonly alt: string;
	readonly animated: boolean;
	readonly fallback: ReactElement | string;
	readonly id: Snowflake;
}

interface UnicodeEmojiProps extends ImageProps {
	readonly emoji: string;
}
