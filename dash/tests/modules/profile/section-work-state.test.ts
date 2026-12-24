import { describe, expect, it } from "vitest";
import {
	initialSectionWorkState,
	type SectionWorkEvent,
	sectionWorkReducer,
	type SectionWorkState,
} from "@/modules/profile/section-work-state.ts";

type Work = "resetting" | "saving";

function after(...events: SectionWorkEvent<Work>[]) {
	return events.reduce<SectionWorkState<Work>>(sectionWorkReducer, initialSectionWorkState);
}

describe("section work", () => {
	it("doesn't start a second write while one runs", () => {
		const saving = after({ type: "started", work: "saving" });

		expect(sectionWorkReducer(saving, { type: "started", work: "resetting" })).toBe(saving);
	});

	it("remembers an edit made while a write runs, and forgets it for the next write", () => {
		const edited = after({ type: "started", work: "saving" }, { type: "edited" });
		expect(edited).toEqual({ isEdited: true, status: "working", work: "saving" });

		const next = [{ type: "succeeded" }, { type: "started", work: "resetting" }] as const;
		expect(next.reduce<SectionWorkState<Work>>(sectionWorkReducer, edited)).toEqual({
			isEdited: false,
			status: "working",
			work: "resetting",
		});
	});

	it("shows a failure until the field is edited or the next write starts", () => {
		const failed = after({ type: "started", work: "saving" }, { message: "No", type: "failed" });
		expect(failed).toEqual({ message: "No", status: "failed" });

		expect(sectionWorkReducer(failed, { type: "edited" })).toEqual({ status: "idle" });
		expect(sectionWorkReducer(failed, { type: "started", work: "saving" }).status).toBe("working");
	});
});
