import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	initialMemberAdminState,
	type MemberAdminEvent,
	memberAdminReducer,
} from "@/modules/leaderboard/member-admin-state.ts";

const anyUserEvent = fc.constantFrom<MemberAdminEvent["type"]>("close", "open", "reset", "save");

it("sends one request at a time for a member, and keeps its state until the answer", async () => {
	await fc.assert(
		fc.property(fc.array(fc.oneof(anyUserEvent, fc.constantFrom("answer", "failure"))), (steps) => {
			let state = initialMemberAdminState;
			let request: "reset" | "save" | null = null;

			for (const step of steps) {
				if (step === "answer" || step === "failure") {
					if (!request) continue;

					const type = request === "reset" ? "resetSettled" : step === "answer" ? "saved" : "saveFailed";
					state = memberAdminReducer(state, { type });
					// A refused edit is still in its dialog
					expect(state.status).toBe(type === "saveFailed" ? "editing" : "idle");
					request = null;
					continue;
				}

				const next = memberAdminReducer(state, { type: step });
				if (request) expect(next).toBe(state);
				if (next !== state && (step === "reset" || step === "save")) request = step;
				state = next;
			}
		}),
	);
});
