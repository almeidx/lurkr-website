import { describe, expect, it } from "vitest";
import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type { GetImportStatusResponse } from "@/modules/dashboard/import/api-types.ts";
import {
	type BotImportState,
	botImportState,
	importBlock,
	type ImportStart,
	isImportPolled,
	isKnownImportKept,
} from "@/modules/dashboard/import/bot-import-state.ts";
import { Time } from "@/utils/time.ts";

const NOW = Date.parse("2026-01-01T12:00:00.000Z");
const RECENT = 10 * Time.Minutes;
const OLD = 2 * Time.Hours;

function anImport(age: number, overrides: Partial<GetImportStatusResponse> = {}) {
	const createdAt = new Date(NOW - age).toISOString();

	return {
		bot: "Mee6",
		completedAt: createdAt,
		createdAt,
		error: null,
		progress: 10,
		rewardsCount: 0,
		updatedAt: createdAt,
		...overrides,
	} satisfies GetImportStatusResponse;
}

const running = { completedAt: null };
const failed = { error: "LeaderboardEmpty" } as const;
const failedAndOpen = { completedAt: null, error: "CancelledByJob" } as const;

const latest = {
	completed: anImport(OLD),
	"completed within the hour": anImport(RECENT),
	failed: anImport(OLD, failed),
	"failed and never marked completed": anImport(OLD, failedAndOpen),
	"failed within the hour": anImport(RECENT, failed),
	"failed within the hour and never marked completed": anImport(RECENT, failedAndOpen),
	none: null,
	running: anImport(OLD, running),
	"running within the hour": anImport(RECENT, running),
	unreadable: "unreadable",
} satisfies Record<string, OptionalResource<GetImportStatusResponse>>;

type Row = [
	start: ImportStart,
	latest: keyof typeof latest,
	status: BotImportState["status"],
	block: ReturnType<typeof importBlock>,
	isPolled: boolean,
];

describe("botImportState", () => {
	it.each<Row>([
		[null, "none", "none", null, false],
		[null, "unreadable", "unreadable", "unreadable", true],
		[null, "running", "running", "running", true],
		[null, "running within the hour", "running", "running", true],
		[null, "completed", "completed", null, false],
		[null, "completed within the hour", "completed", "rateLimited", false],
		[null, "failed", "failed", null, false],
		[null, "failed within the hour", "failed", "rateLimited", false],
		[null, "failed and never marked completed", "failed", null, false],
		[null, "failed within the hour and never marked completed", "failed", "rateLimited", false],

		["pending", "none", "starting", "running", true],
		["pending", "unreadable", "starting", "running", true],
		["pending", "running", "running", "running", true],
		["pending", "running within the hour", "running", "running", true],
		["pending", "completed", "starting", "running", true],
		["pending", "completed within the hour", "completed", "rateLimited", false],
		["pending", "failed", "starting", "running", true],
		["pending", "failed within the hour", "failed", "rateLimited", false],
		["pending", "failed and never marked completed", "starting", "running", true],
		["pending", "failed within the hour and never marked completed", "failed", "rateLimited", false],

		["started", "none", "starting", "running", true],
		["started", "unreadable", "starting", "running", true],
		["started", "running", "running", "running", true],
		["started", "running within the hour", "running", "running", true],
		["started", "completed", "completed", null, false],
		["started", "completed within the hour", "completed", "rateLimited", false],
		["started", "failed", "failed", null, false],
		["started", "failed within the hour", "failed", "rateLimited", false],
		["started", "failed and never marked completed", "failed", null, false],
		["started", "failed within the hour and never marked completed", "failed", "rateLimited", false],

		["rateLimited", "none", "rateLimited", "rateLimited", false],
		["rateLimited", "unreadable", "unreadable", "unreadable", true],
		["rateLimited", "running", "running", "running", true],
		["rateLimited", "running within the hour", "running", "running", true],
		["rateLimited", "completed", "rateLimited", "rateLimited", false],
		["rateLimited", "completed within the hour", "completed", "rateLimited", false],
		["rateLimited", "failed", "rateLimited", "rateLimited", false],
		["rateLimited", "failed within the hour", "failed", "rateLimited", false],
		["rateLimited", "failed and never marked completed", "rateLimited", "rateLimited", false],
		["rateLimited", "failed within the hour and never marked completed", "failed", "rateLimited", false],

		["failed", "none", "startFailed", null, false],
		["failed", "unreadable", "unreadable", "unreadable", true],
		["failed", "running", "running", "running", true],
		["failed", "running within the hour", "running", "running", true],
		["failed", "completed", "startFailed", null, false],
		["failed", "completed within the hour", "completed", "rateLimited", false],
		["failed", "failed", "startFailed", null, false],
		["failed", "failed within the hour", "failed", "rateLimited", false],
		["failed", "failed and never marked completed", "startFailed", null, false],
		["failed", "failed within the hour and never marked completed", "failed", "rateLimited", false],
	])("start %s, latest import %s: %s, blocked by %s, polled: %s", (start, key, status, block, isPolled) => {
		const state = botImportState(start, latest[key], NOW);

		expect(state.status).toBe(status);
		expect(importBlock(state)).toBe(block);
		expect(isImportPolled(state, false)).toBe(isPolled);
	});

	it("allows another import from exactly an hour after the last one was started, not completed", () => {
		const justCompleted = { completedAt: new Date(NOW).toISOString() };

		expect(importBlock(botImportState(null, anImport(Time.Hours - 1, justCompleted), NOW))).toBe("rateLimited");
		expect(importBlock(botImportState(null, anImport(Time.Hours, justCompleted), NOW))).toBeNull();
	});

	it("keeps the dates of the last import when another one fails to start", () => {
		expect(botImportState("failed", latest.completed, NOW)).toEqual({
			dates: { completedAt: new Date(NOW - OLD), createdAt: new Date(NOW - OLD) },
			status: "startFailed",
		});
	});
});

describe("isImportPolled", () => {
	it.each(["none", "completed", "completed within the hour", "failed"] as const)(
		"reads again after a failed read, with %s known",
		(key) => {
			expect(isImportPolled(botImportState(null, latest[key], NOW), true)).toBe(true);
		},
	);
});

describe("isKnownImportKept", () => {
	it.each(["none", "running", "completed", "failed"] as const)("keeps %s when a later read fails", (key) => {
		expect(isKnownImportKept("unreadable", latest[key])).toBe(true);
	});

	it.each([undefined, "unreadable"] as const)("shows a read that fails with %s known", (known) => {
		expect(isKnownImportKept("unreadable", known)).toBe(false);
	});

	it.each(["none", "running", "completed"] as const)("replaces what is known with a read that finds %s", (key) => {
		expect(isKnownImportKept(latest[key], latest.running)).toBe(false);
		expect(isKnownImportKept(latest[key], "unreadable")).toBe(false);
	});
});
