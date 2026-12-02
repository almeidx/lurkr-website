import { type ComponentProps, useState } from "react";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";

export function ImageWithFallback({ alt, src, fallback = fallbackAvatarImg, ...props }: ImageWithFallbackProps) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	const shouldUseFallback = !src || failedSrc === src;

	return (
		<img
			alt={alt}
			decoding="async"
			loading="lazy"
			{...props}
			onError={() => !shouldUseFallback && setFailedSrc(src)}
			// An image the server rendered can fail before React is listening for its error event.
			ref={(image) => {
				if (image?.complete && image.naturalWidth === 0 && !shouldUseFallback) {
					setFailedSrc(src);
				}
			}}
			src={shouldUseFallback ? fallback : src}
		/>
	);
}

interface ImageWithFallbackProps extends Omit<ComponentProps<"img">, "src"> {
	readonly alt: string;
	readonly fallback?: string;
	readonly src: string | null;
}
