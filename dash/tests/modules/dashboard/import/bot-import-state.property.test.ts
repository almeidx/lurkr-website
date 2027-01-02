import * as fc from "fast-check";
import { expect, it } from "vitest";
import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type { GetImportStatusResponse } from "@/modules/dashboard/import/api-types.ts";
import { botImportState, importBlock, type ImportStart } from "@/modules/dashboard/import/bot-import-state.ts";
import { Time } from "@/utils/time.ts";

const NOW = Date.parse("2026-01-01T12:00:00.000Z");

const anyStart = fc.constantFrom<ImportStart>(null, "failed", "pending", "rateLimited", "started");

const anyImport: fc.Arbitrary<GetImportStatusResponse> = fc
	.record({
		age: fc.nat(3 * Time.Hours),
		error: fc.constantFrom(null, "CancelledByJob" as const),
		isCompleted: fc.boolean(),
	})
	.map(({ age, error, isCompleted }) => {
		const createdAt = new Date(NOW - age).toISOString();
		return {
			completedAt: isCompleted ? createdAt : null,
			createdAt,
			error,
			progress: 0,
			rewardsCount: 0,
			updatedAt: createdAt,
		};
	});

const anyLatest: fc.Arbitrary<OptionalResource<GetImportStatusResponse>> = fc.oneof(
	fc.constantFrom(null, "unreadable" as const),
	anyImport,
);

it("lets an import start only when none can be running and none was started within the hour", async () => {
	await fc.assert(
		fc.property(anyStart, anyLatest, (start, latest) => {
			const known = latest === "unreadable" ? null : latest;
			const isRunning = known?.completedAt === null && known.error === null;
			const isRecent = known !== null && NOW - Date.parse(known.createdAt) < Time.Hours;
			// Accepted, and the import it started did not show up yet
			const isAwaited = start === "pending" || (start === "started" && known === null);

			expect(importBlock(botImportState(start, latest, NOW)) === null).toBe(
				latest !== "unreadable" && !isRunning && !isRecent && !isAwaited && start !== "rateLimited",
			);
		}),
	);
});
