import { type ComponentProps, type ReactElement, useState } from "react";
import { emojiImage, type Snowflake } from "@/utils/discord-cdn.ts";

// A custom emoji, or what stands for it when its image does not load: one the server has since deleted, say
export function EmojiImage({ alt, animated, fallback, id, ...props }: EmojiImageProps) {
	const [hasFailed, setHasFailed] = useState(false);

	return hasFailed ? (
		fallback
	) : (
		<img {...props} alt={alt} onError={() => setHasFailed(true)} src={emojiImage(id, animated)} />
	);
}

interface EmojiImageProps extends Omit<ComponentProps<"img">, "alt" | "id" | "onError" | "src"> {
	readonly alt: string;
	readonly animated: boolean;
	readonly fallback: ReactElement | string;
	readonly id: Snowflake;
}
