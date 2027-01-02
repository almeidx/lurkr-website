import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getReturnUrl, parseSignInAttempt, serializeSignInAttempt } from "@/modules/session/sign-in-attempt.ts";
import { isProtectedPath } from "@/modules/session/signed-in-pages.ts";

const ORIGIN = "https://lurkr.test";

const anyState = fc.string({ maxLength: 64, minLength: 64, unit: anyCharacterOf("0123456789abcdef") });
const anyProtectedPath = fc.constantFrom("/profile", "/guilds", "/guilds/1/leveling", "/levels/lurkr/me");
const anyPath = fc.oneof(
	// Another origin, behind what browsers read as the slashes before one
	fc
		.tuple(fc.string({ maxLength: 4, unit: anyCharacterOf("/\\\t\n") }), anyProtectedPath)
		.map(([slashes, path]) => `${slashes}evil.test${path}`),
	// Pieces that lead to another path than the one written
	fc
		.array(
			fc.oneof(
				anyProtectedPath,
				fc.constantFrom("/", "\\", "..", ".", "\t", "@", ":", "?", "#", "%2e", "%2F", "https:"),
				fc.string({ unit: "binary" }),
			),
		)
		.map((pieces) => pieces.join("")),
);

describe("a sign-in", () => {
	it("goes back to a protected page of this site or to the home page, whatever it was asked for", async () => {
		await fc.assert(
			fc.property(fc.option(anyPath), (returnPath) => {
				const { href, origin, pathname } = getReturnUrl(returnPath, ORIGIN);

				expect(origin).toBe(ORIGIN);
				expect(isProtectedPath(pathname) || href === `${ORIGIN}/`).toBe(true);
			}),
		);
	});

	it("keeps its page with it, in a cookie browsers take", async () => {
		await fc.assert(
			fc.property(anyState, anyPath, (state, asked) => {
				const { pathname: returnPath } = getReturnUrl(asked, ORIGIN);
				const cookie = serializeSignInAttempt({ returnPath, state });

				expect(parseSignInAttempt(cookie)).toEqual({ returnPath, state });
				expect(getReturnUrl(returnPath, ORIGIN).pathname).toBe(returnPath);
				expect(encodeURIComponent(cookie).length).toBeLessThan(4000);
			}),
		);
	});
});
