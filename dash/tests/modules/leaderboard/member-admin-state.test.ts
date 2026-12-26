import { describe, expect, it } from "vitest";
import {
	type MemberAdminEvent,
	memberAdminReducer,
	type MemberAdminState,
} from "@/modules/leaderboard/member-admin-state.ts";

const EVENTS: MemberAdminEvent["type"][] = ["close", "open", "reset", "resetSettled", "save", "saved", "saveFailed"];

/** What each event that applies to `status` leads to. The others must return the same object: nothing is sent for them. */
function transitions(status: MemberAdminState["status"]) {
	const state: MemberAdminState = { status };

	return Object.fromEntries(
		EVENTS.map((type) => [type, memberAdminReducer(state, { type })] as const)
			.filter(([, next]) => next !== state)
			.map(([type, next]) => [type, next.status]),
	);
}

describe("member admin state", () => {
	it("saves nothing without an open dialog", () => {
		expect(transitions("idle")).toEqual({ open: "editing", reset: "resetting" });
	});

	it("doesn't close an open dialog, or reset next to it, for the answer to an earlier request", () => {
		expect(transitions("editing")).toEqual({ close: "idle", save: "saving" });
	});

	it("keeps the dialog open until the save is answered, and after a refusal", () => {
		expect(transitions("saving")).toEqual({ saved: "idle", saveFailed: "editing" });
	});

	it("starts nothing else while the level is being reset", () => {
		expect(transitions("resetting")).toEqual({ resetSettled: "idle" });
	});
});
