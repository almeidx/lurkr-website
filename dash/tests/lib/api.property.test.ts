import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("VITE_API_URL", "https://api.example.com");
const { publicApi, signedInOrNull } = await import("@/lib/api.ts");

describe("a request the API refuses for a while", () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it("is asked again only when the wait is 3 seconds or less, in seconds or as a date", async () => {
		const anyWait = fc.oneof(fc.integer({ max: 6, min: 1 }), fc.integer({ max: 100_000, min: 1 }));

		await fc.assert(
			fc.asyncProperty(anyWait, fc.boolean(), fc.constantFrom(429, 503), async (wait, isDate, status) => {
				vi.setSystemTime("2026-01-01T00:00:00Z");
				const retryAfter = isDate ? new Date(Date.now() + wait * 1000).toUTCString() : String(wait);
				const fetch = vi
					.fn<typeof globalThis.fetch>()
					.mockImplementation(async () => Response.json({}))
					.mockImplementationOnce(async () => Response.json({}, { headers: { "Retry-After": retryAfter }, status }));

				const outcome = publicApi
					.get("stats", { fetch })
					.json()
					.then(
						() => "answered",
						() => "failed",
					);
				await vi.advanceTimersByTimeAsync(3000);

				await expect(Promise.race([outcome, Promise.resolve("waiting")])).resolves.toBe(
					wait <= 3 ? "answered" : "failed",
				);
				expect(fetch).toHaveBeenCalledTimes(wait <= 3 ? 2 : 1);
			}),
		);
	});
});

it("takes only a 401 for being signed out, never another failure", async () => {
	await fc.assert(
		fc.asyncProperty(fc.oneof(fc.constant(401), fc.integer({ max: 599, min: 400 })), async (status) => {
			const fetch = async () => Response.json({}, { status });
			const user = signedInOrNull(publicApi.get("users/@me", { fetch, retry: 0 }).json());

			await (status === 401
				? expect(user).resolves.toBeNull()
				: expect(user).rejects.toMatchObject({ response: { status } }));
		}),
	);
});
