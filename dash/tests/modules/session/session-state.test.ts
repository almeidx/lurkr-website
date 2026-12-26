import { describe, expect, it } from "vitest";
import type { User } from "@/modules/session/api-types.ts";
import { currentSession } from "@/modules/session/session-state.ts";

const user: User = {
	accentColour: null,
	avatar: null,
	backgroundBlacklistedUntil: null,
	discriminator: "0",
	globalName: "Tester",
	hasBackground: false,
	id: "100000000000000003",
	locale: null,
	premium: "None",
	premiumGuild: null,
	username: "tester",
};

describe("currentSession", () => {
	it("signs the user out once the API stops accepting the token the page loaded with", () => {
		expect(currentSession(null, { status: "signedIn", user })).toEqual({ status: "signedOut" });
	});

	it("signs the user in when the API answers after failing on the first load", () => {
		expect(currentSession(user, { status: "unknown" })).toEqual({ status: "signedIn", user });
	});

	it("doesn't take a failure for a signed-out visitor", () => {
		expect(currentSession(undefined, { status: "unknown" })).toEqual({ status: "unknown" });
	});
});
