import { describe, expect, it } from "vitest";
import { formatPing, type Shard, shardHealth, summarizeShards } from "../../../src/modules/status/shard-status.ts";

function shard(overrides: Partial<Shard> = {}): Shard {
	return {
		guilds: 1_000,
		members: 50_000,
		online: true,
		ping: 40,
		shardId: 0,
		updatedAt: "2026-01-01T00:00:00.000Z",
		uptime: 60_000,
		...overrides,
	};
}

const offline = shard({
	guilds: 0,
	members: 0,
	online: false,
	ping: 0,
	updatedAt: "2025-12-31T23:00:00.000Z",
	uptime: 0,
});

describe("shardHealth", () => {
	it("is slow only above 200ms", () => {
		expect(shardHealth(shard({ ping: 200 }))).toBe("online");
		expect(shardHealth(shard({ ping: 201 }))).toBe("slow");
	});

	it("is offline whatever the ping", () => {
		expect(shardHealth(offline)).toBe("offline");
		expect(shardHealth(shard({ online: false, ping: 900 }))).toBe("offline");
	});
});

describe("formatPing", () => {
	it("rounds the ping", () => {
		expect(formatPing(shard({ ping: 41.6 }))).toBe("42ms");
	});

	it("has nothing for an offline shard, or one that has not measured it yet", () => {
		expect(formatPing(offline)).toBeNull();
		expect(formatPing(shard({ ping: 0 }))).toBeNull();
	});
});

describe("summarizeShards", () => {
	it("counts each state and totals the online shards", () => {
		const summary = summarizeShards([shard(), shard({ ping: 300, shardId: 1 }), offline]);

		expect(summary.counts).toEqual({ offline: 1, online: 1, slow: 1 });
		expect(summary.guilds).toBe(2_000);
		expect(summary.members).toBe(100_000);
	});

	it("averages the ping of the shards that have one", () => {
		expect(summarizeShards([shard({ ping: 40 }), shard({ ping: 61 }), shard({ ping: 0 }), offline]).averagePing).toBe(
			51,
		);
		expect(summarizeShards([offline, shard({ ping: 0 })]).averagePing).toBeNull();
	});

	it("takes the latest report", () => {
		const summary = summarizeShards([offline, shard(), shard({ updatedAt: null })]);

		expect(summary.lastReportAt).toBe(Date.parse("2026-01-01T00:00:00.000Z"));
		expect(summarizeShards([shard({ updatedAt: null })]).lastReportAt).toBeNull();
	});
});
