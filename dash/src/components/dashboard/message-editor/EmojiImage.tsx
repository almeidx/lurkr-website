import { type ComponentProps, type ReactElement, useState } from "react";
import { emojiImage, type Snowflake } from "@/utils/discord-cdn.ts";
import { twemojiUrl } from "@/utils/emoji-sequences.ts";

// A custom emoji, or what stands for it when its image does not load: one the server has since deleted, say
export function EmojiImage({ alt, animated, fallback, id, ...props }: EmojiImageProps) {
	const src = emojiImage(id, animated);
	const [failed, setFailed] = useState<string>();

	return failed === src ? fallback : <img {...props} alt={alt} onError={() => setFailed(src)} src={src} />;
}

// A standard emoji as Discord draws it, with Twemoji: or as the device draws it, when the image does not load. The
// images are another site's, which is not told the page that asks for one.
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
