import * as fc from "fast-check";
import { expect, it } from "vitest";
import { cropRectangle } from "@/modules/profile/crop-rectangle.ts";

const anySize = fc.integer({ max: 10_000, min: 1 });
// Not `fc.double()`, which mostly makes numbers close to 0
const anyPercent = fc.integer({ max: 100_000, min: 0 }).map((thousandths) => thousandths / 1000);
/** Where a side of the crop starts and how long it is, both in percent. */
const anySide = fc
	.tuple(anyPercent, anyPercent)
	.map((edges) => [Math.min(...edges), Math.max(...edges) - Math.min(...edges)] as const);

it("cuts out what is shown, to half a pixel, and nothing outside the image", async () => {
	await fc.assert(
		fc.property(anySize, anySize, anySide, anySide, (imageWidth, imageHeight, [x, width], [y, height]) => {
			const cut = cropRectangle({ height, unit: "%", width, x, y }, imageWidth, imageHeight);

			for (const [start, length, shownStart, shownLength, size] of [
				[cut.left, cut.width, x, width, imageWidth],
				[cut.top, cut.height, y, height, imageHeight],
			] as const) {
				expect(start).toBeGreaterThanOrEqual(0);
				expect(length).toBeGreaterThanOrEqual(0);
				expect(start + length).toBeLessThanOrEqual(size);
				expect(Math.abs(start - (shownStart * size) / 100)).toBeLessThan(0.5 + 1e-6);
				expect(Math.abs(start + length - ((shownStart + shownLength) * size) / 100)).toBeLessThan(0.5 + 1e-6);
			}
		}),
	);
});
