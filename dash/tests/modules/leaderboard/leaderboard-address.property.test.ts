import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { is, parse } from "valibot";
import { expect, it } from "vitest";
import { LEADERBOARD_MAX_PAGE, leaderboardSearchSchema } from "@/modules/leaderboard/search.ts";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";

it("reads any page in the URL as one there is, or as the first", async () => {
	const anyPage = fc.oneof(fc.anything(), fc.integer({ max: 200, min: -10 }), fc.double());

	await fc.assert(
		fc.property(anyPage, (typed) => {
			const { page = 1 } = parse(leaderboardSearchSchema, { page: typed });

			expect(Number.isInteger(page) && page >= 1 && page <= LEADERBOARD_MAX_PAGE).toBe(true);
			if (typeof typed === "number" && Number.isInteger(typed) && typed >= 1 && typed <= LEADERBOARD_MAX_PAGE) {
				expect(page).toBe(typed);
			}
		}),
	);
});

it("takes no vanity that would mean something else in the path of an API request", async () => {
	const anyEntry = fc.oneof(fc.string(), fc.string({ unit: anyCharacterOf("ab1/.?#%\\ \n") }));

	await fc.assert(
		fc.property(anyEntry, (entry) => {
			fc.pre(is(vanitySchema, entry));

			expect(new URL(`levels/${entry}`, "https://api.example.com").href).toBe(
				`https://api.example.com/levels/${entry}`,
			);
		}),
	);
});
