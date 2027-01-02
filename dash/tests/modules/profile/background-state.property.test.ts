import * as fc from "fast-check";
import { expect, it } from "vitest";
import { backgroundReducer, initialBackgroundState } from "@/modules/profile/background-state.ts";

const ANSWERS = {
	deleting: { answer: "deleted", failure: "deleteFailed" },
	refreshing: { answer: "refreshed", failure: "refreshed" },
	uploading: { answer: "uploaded", failure: "uploadFailed" },
} as const;

const anyFile = fc.constantFrom("image/png", "image/gif").map((type) => new File([""], "background", { type }));

const anyStep = fc.oneof(
	fc.record({ file: anyFile, type: fc.constant("filePicked" as const) }),
	fc.constantFrom("dismissed", "uploadStarted", "deleteRequested", "deleteStarted").map((type) => ({ type }) as const),
	fc.constantFrom("answer", "failure"),
	// An answer that belongs to no running request
	fc.constantFrom("deleted", "deleteFailed", "refreshed", "uploaded", "uploadFailed"),
);

it("leaves a running request only with its own answer, and uploads the file it shows", async () => {
	await fc.assert(
		fc.property(fc.array(anyStep), (steps) => {
			let state = initialBackgroundState;

			for (const step of steps) {
				const answers = state.status in ANSWERS ? ANSWERS[state.status as keyof typeof ANSWERS] : null;

				if (step === "answer" || step === "failure") {
					if (!answers) continue;

					const next = backgroundReducer(state, { type: answers[step] });
					expect(next).not.toBe(state);
					// A file that could not be uploaded can be sent again
					if (answers[step] === "uploadFailed") expect(next).toMatchObject({ file: "file" in state && state.file });
					state = next;
					continue;
				}

				const event = typeof step === "string" ? { type: step } : step;
				const isOwnAnswer = answers !== null && Object.values<string>(answers).includes(event.type);
				const isAnswer = typeof step === "string";
				if (isOwnAnswer) continue;

				const next = backgroundReducer(state, event);
				if (answers || isAnswer) expect(next).toBe(state);
				if (next.status === "uploading" && state.status === "cropping") expect(next.file).toBe(state.file);
				state = next;
			}
		}),
	);
});
