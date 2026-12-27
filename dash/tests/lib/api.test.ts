import { inspect } from "node:util";
import { isHTTPError, isNetworkError, isTimeoutError } from "ky";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("VITE_API_URL", "https://api.example.com");
const { publicApi } = await import("@/lib/api.ts");

/** Requests `stats` from an API that refuses the first request and answers the ones after it. */
function requestRefusedOnce(status: number, headers: Record<string, string>) {
	const fetch = vi
		.fn<typeof globalThis.fetch>()
		.mockImplementation(async () => Response.json({ guildCount: 1 }))
		.mockImplementationOnce(async () => Response.json({ message: "Slow down" }, { headers, status }));
	const outcome = publicApi
		.get("stats", { fetch })
		.json()
		.catch((error: unknown) => error);

	return { fetch, outcome };
}

describe("a failed request that is logged", () => {
	it.each([
		["refused", isHTTPError, async () => Response.json({ message: "No" }, { status: 403 })],
		["without a connection", isNetworkError, vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"))],
		["timed out", isTimeoutError, async () => new Promise<Response>(() => {})],
	])("does not print its credentials when %s", async (_, isExpected, fetch) => {
		const error: unknown = await publicApi
			.get("stats", { fetch, headers: { Authorization: "Bearer secret" }, retry: 0, timeout: 10 })
			.json()
			.catch((error: unknown) => error);

		expect(isExpected(error)).toBe(true);
		expect(inspect(error, { depth: Infinity })).not.toContain("secret");
	});
});

describe("the wait before a retry", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		["seconds", 429, "60"],
		["a date", 429, "Thu, 01 Jan 2026 00:01:00 GMT"],
		["seconds, when unavailable", 503, "60"],
	])("fails at once with the API's message when it asks for a long one in %s", async (_, status, retryAfter) => {
		const { fetch, outcome } = requestRefusedOnce(status, { "Retry-After": retryAfter });
		await vi.advanceTimersByTimeAsync(0);

		await expect(Promise.race([outcome, Promise.resolve("waiting")])).resolves.toMatchObject({
			message: `${status}: Slow down`,
		});
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it.each([401, 404])("never comes for a %i, which is asked once", async (status) => {
		const { fetch, outcome } = requestRefusedOnce(status, {});
		await vi.advanceTimersByTimeAsync(5_000);

		await expect(outcome).resolves.toMatchObject({ message: `${status}: Slow down` });
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it("is as long as the API asks for when that is short", async () => {
		const { fetch, outcome } = requestRefusedOnce(429, { "Retry-After": "2" });

		await vi.advanceTimersByTimeAsync(1_900);
		expect(fetch).toHaveBeenCalledTimes(1);

		await vi.advanceTimersByTimeAsync(100);
		await expect(outcome).resolves.toEqual({ guildCount: 1 });
	});

	it("is not the rest of the rate limit's window, which the API sends with every answer", async () => {
		const { outcome } = requestRefusedOnce(503, { "X-RateLimit-Reset": "60" });
		await vi.advanceTimersByTimeAsync(5_000);

		await expect(Promise.race([outcome, Promise.resolve("waiting")])).resolves.toEqual({ guildCount: 1 });
	});
});
