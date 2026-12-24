import { describe, expect, it } from "vitest";
import {
	initialLookupSource,
	type LookupSource,
	lookupTerm,
	settleLookupSource,
} from "@/modules/status/server-lookup-state.ts";

const A = "100000000000000001";
const B = "999999999999999999";

/** `term` typed while the page's hash was `hash`. */
const typed = (term: string, hash = ""): LookupSource => ({ hash, status: "typed", term });

/** The field's text after the hash went through each of `hashes`. */
function fieldAfter(source: LookupSource, ...hashes: string[]) {
	return lookupTerm(hashes.reduce(settleLookupSource, source), hashes.at(-1) ?? "");
}

describe("the looked up server", () => {
	it("follows the hash until something is typed, with every digit of the ID", () => {
		expect(fieldAfter(initialLookupSource, B)).toBe(B);
		expect(fieldAfter(initialLookupSource, B, A)).toBe(A);
		expect(fieldAfter(initialLookupSource, B, "")).toBe("");
		expect(fieldAfter(initialLookupSource, "shards")).toBe("");
	});

	it("keeps what was typed while the hash names the same server", () => {
		expect(fieldAfter(typed(A), A)).toBe(A);
		expect(fieldAfter(typed("123"), "")).toBe("123");
		expect(fieldAfter(typed("123"), "shards")).toBe("123");
	});

	it("gives way to a link to another server, and to the same page without one", () => {
		expect(fieldAfter(typed(A), A, B)).toBe(B);
		expect(fieldAfter(typed("123"), A)).toBe(A);
		expect(fieldAfter(typed(A), A, "")).toBe("");
		expect(fieldAfter(typed(A), A, "shards")).toBe("");
	});

	it("does not bring back an abandoned term when the hash returns to what it was", () => {
		expect(fieldAfter(typed("123"), A, "")).toBe("");
	});

	it("keeps what was typed until the hash it writes arrives", () => {
		const partial = A.slice(0, 16);

		expect(fieldAfter(typed(A, ""), "", A)).toBe(A);
		expect(fieldAfter(typed(partial, A), A, "")).toBe(partial);
	});
});
