import { describe, expect, it } from "vitest";
import {
	type MemberAdminEvent,
	memberAdminReducer,
	type MemberAdminState,
} from "@/modules/leaderboard/member-admin-state.ts";

const EVENTS: MemberAdminEvent["type"][] = ["close", "open", "reset", "resetSettled", "save", "saved", "saveFailed"];

/** The events that change `state`. */
function eventsOf(state: MemberAdminState) {
	return EVENTS.filter((type) => memberAdminReducer(state, { type }) !== state);
}

describe("member admin state", () => {
	it("keeps the dialog open until the save is answered", () => {
		expect(eventsOf({ status: "saving" })).toEqual(["saved", "saveFailed"]);
	});

	it("keeps a refused edit open", () => {
		expect(memberAdminReducer({ status: "saving" }, { type: "saveFailed" })).toEqual({ status: "editing" });
	});

	it("starts nothing else while the level is being reset", () => {
		expect(eventsOf({ status: "resetting" })).toEqual(["resetSettled"]);
	});
});
