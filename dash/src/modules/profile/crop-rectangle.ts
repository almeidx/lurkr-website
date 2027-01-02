import type { PercentCrop } from "react-image-crop";

/** The pixels of an image of `imageWidth` by `imageHeight` that `crop` shows. */
export function cropRectangle(crop: PercentCrop, imageWidth: number, imageHeight: number) {
	const scaleX = imageWidth / 100;
	const scaleY = imageHeight / 100;
	// The edges are rounded, not the size: a rounded position and a rounded size can add up to a pixel outside the image
	const left = Math.round(crop.x * scaleX);
	const top = Math.round(crop.y * scaleY);

	return {
		height: Math.round((crop.y + crop.height) * scaleY) - top,
		left,
		top,
		width: Math.round((crop.x + crop.width) * scaleX) - left,
	};
}
