import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { array, getDotPath, number, object, pipe, safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { coerceToInt, uniqueBy } from "@/utils/schemas.ts";

describe("coerceToInt", () => {
	it("reads every whole number back as itself", async () => {
		await fc.assert(
			fc.property(fc.maxSafeInteger(), (value) => {
				expect(safeParse(coerceToInt, String(value)).output).toBe(value);
			}),
		);
	});

	it("takes nothing but digits with a sign, whatever `Number()` makes of it", async () => {
		const anyText = fc.oneof(
			fc.string(),
			fc.string({ unit: anyCharacterOf("0123456789+-.exXbn_ \t") }),
			fc.double().map(String),
		);

		await fc.assert(
			fc.property(anyText, (text) => {
				const { output, success } = safeParse(coerceToInt, text);

				expect(success).toBe(/^[+-]?\d+$/.test(text.trim()) && Number.isSafeInteger(Number(text)));
				if (success) expect(BigInt(output)).toBe(BigInt(text.trim().replace("+", "")));
			}),
		);
	});
});

it("reports exactly the entries that repeat an earlier one", async () => {
	const schema = pipe(array(object({ flagId: number() })), uniqueBy("flagId", "Again"));

	await fc.assert(
		fc.property(fc.array(fc.nat(5)), (flagIds) => {
			const { issues = [] } = safeParse(
				schema,
				flagIds.map((flagId) => ({ flagId })),
			);

			expect(issues.map((issue) => getDotPath(issue))).toEqual(
				flagIds.flatMap((flagId, index) => (flagIds.indexOf(flagId) < index ? [`${index}.flagId`] : [])),
			);
		}),
	);
});
