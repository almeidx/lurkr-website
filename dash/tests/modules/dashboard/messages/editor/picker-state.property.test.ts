import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIRST, initialPickerState, move, pickerReducer } from "@/modules/dashboard/messages/editor/picker-state.ts";

const anyKey = fc.constantFrom("ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp");

/** An emoji in a grid of sections, most of which don't fill their last row. */
const anyEmoji = fc.array(fc.integer({ max: 20, min: 1 }), { maxLength: 4, minLength: 1 }).chain((lengths) =>
	fc
		.nat(lengths.length - 1)
		.chain((section) => fc.record({ index: fc.nat(lengths[section]! - 1), section: fc.constant(section) }))
		.map((position) => ({ position, sections: lengths.map((length) => ({ cells: { length } })) })),
);

describe("an arrow key in the emoji picker", () => {
	it("leads from any emoji to an emoji", async () => {
		await fc.assert(
			fc.property(anyEmoji, anyKey, ({ position, sections }, key) => {
				const { index, section } = move(sections, position, key);

				expect(index).toBeGreaterThanOrEqual(0);
				expect(index).toBeLessThan(sections[section]?.cells.length ?? 0);
			}),
		);
	});

	it("leads back with left after right, except from the last emoji", async () => {
		await fc.assert(
			fc.property(anyEmoji, ({ position, sections }) => {
				const right = move(sections, position, "ArrowRight");
				fc.pre(right !== position);

				expect(move(sections, right, "ArrowLeft")).toEqual(position);
			}),
		);
	});

	it.each(["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"])("leads nowhere without results: %s", (key) => {
		expect(move([], FIRST, key)).toBe(FIRST);
	});
});

it("leaves left and right to the search text while the pointer moves over the emojis", async () => {
	const anyPosition = fc.record({ index: fc.nat(30), section: fc.nat(5) });

	await fc.assert(
		fc.property(fc.string({ minLength: 1 }), fc.array(anyPosition), (query, positions) => {
			const typed = pickerReducer(initialPickerState, { query, type: "typed" });
			const pointed = positions.reduce((state, position) => pickerReducer(state, { position, type: "pointed" }), typed);

			expect(pointed).toMatchObject({ query, status: "text" });
		}),
	);
});
