import { describe, expect, test } from "vitest";
import { getReturnUrl, parseSignInAttempt, serializeSignInAttempt } from "@/modules/session/sign-in-attempt.ts";

const ORIGIN = "https://lurkr.test";
const STATE = "0123456789abcdef".repeat(4);

describe("the sign-in's cookie", () => {
	test.each(["/", "/profile", "/guilds/100000000000000001/leveling", "/guilds/a%2Fb"])("keeps %s", (returnPath) => {
		const attempt = { returnPath, state: STATE };
		expect(parseSignInAttempt(serializeSignInAttempt(attempt))).toEqual(attempt);
	});

	test("has a state no answer matches when there is none", () => {
		expect(parseSignInAttempt("").state).toBe("");
	});

	test("goes back to the home page when it holds only a state", () => {
		const { returnPath, state } = parseSignInAttempt(STATE);
		expect(state).toBe(STATE);
		expect(getReturnUrl(returnPath, ORIGIN).href).toBe(`${ORIGIN}/`);
	});
});

describe("getReturnUrl", () => {
	test.each(["/profile", "/guilds", "/guilds/100000000000000001/leveling", "/levels/some-vanity/me"])(
		"goes back to the protected page %s",
		(path) => {
			expect(getReturnUrl(path, ORIGIN).href).toBe(`${ORIGIN}${path}`);
		},
	);

	test.each([
		null,
		"",
		"profile",
		"https://evil.test/profile",
		"//evil.test/profile",
		"/\\evil.test/profile",
		"/\t/evil.test/profile",
		"/privacy",
		"/profile/../privacy",
		"/api/auth/login",
		// Too long for a cookie: the browser would refuse the state with it
		`/guilds/${"a".repeat(5000)}`,
	])("goes to the home page for %j", (path) => {
		expect(getReturnUrl(path, ORIGIN).href).toBe(`${ORIGIN}/`);
	});
});
