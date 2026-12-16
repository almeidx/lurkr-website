export const MAX_API_KEYS = 5;

export const BACKGROUND_MAX_FILE_SIZE_MB = 5;

/** The image types a background can be uploaded as, with the name each goes by. */
export const BACKGROUND_TYPES: Readonly<Record<string, string>> = {
	"image/jpeg": "JPEG",
	"image/png": "PNG",
	"image/webp": "WebP",
};

/**
 * The width of a rank card background over its height. The `aspect-4/1` classes and the preview's size in
 * `background-manager.tsx` repeat it, as Tailwind only sees class names that are written out.
 */
export const BACKGROUND_ASPECT_RATIO = 4;
