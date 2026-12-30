import { describe, expect, it } from "vitest";
import {
	initialLookupSource,
	lookedUpGuildId,
	type LookupSource,
	settleLookupSource,
} from "@/modules/status/server-lookup-state.ts";

const A = "100000000000000001";
const B = "999999999999999999";

/** `guildId` picked while the page's hash was `hash`. */
const picked = (guildId: string | null, hash = ""): LookupSource => ({ guildId, hash, status: "picked" });

/** The server looked up after the hash went through each of `hashes`. */
function serverAfter(source: LookupSource, ...hashes: string[]) {
	return lookedUpGuildId(hashes.reduce(settleLookupSource, source), hashes.at(-1) ?? "");
}

describe("the looked up server", () => {
	it("follows the hash until one is picked, with every digit of the ID", () => {
		expect(serverAfter(initialLookupSource, B)).toBe(B);
		expect(serverAfter(initialLookupSource, B, A)).toBe(A);
		expect(serverAfter(initialLookupSource, B, "")).toBeNull();
		expect(serverAfter(initialLookupSource, "shards")).toBeNull();
	});

	it("gives way to a link to another server, and to the same page without one", () => {
		expect(serverAfter(picked(A), A, B)).toBe(B);
		expect(serverAfter(picked(null), A)).toBe(A);
		expect(serverAfter(picked(A), A, "")).toBeNull();
		expect(serverAfter(picked(A), A, "shards")).toBeNull();
	});

	it("does not bring back an abandoned pick when the hash returns to what it was", () => {
		expect(serverAfter(picked(A, B), B, "", B)).toBe(B);
	});

	it("keeps the pick until the hash it writes arrives", () => {
		expect(serverAfter(picked(A, ""), "", A)).toBe(A);
		expect(serverAfter(picked(null, A), A, "")).toBeNull();
	});
});
