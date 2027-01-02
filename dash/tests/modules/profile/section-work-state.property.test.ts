import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	initialSectionWorkState,
	mayFillField,
	sectionWorkReducer,
	type SectionWorkState,
} from "@/modules/profile/section-work-state.ts";

type Write = "resetting" | "saving";

interface Work {
	readonly isEdited: boolean;
	readonly isWrite: boolean;
	readonly task: symbol;
}

// A number is the answer to the piece of work that was started that many pieces ago
const anyStep = fc.oneof(
	fc.constantFrom("edit", "read", "write"),
	fc.record({ ago: fc.nat(3), hasFailed: fc.boolean() }),
);

it("runs one write at a time, and no late answer undoes an edit or ends the work that replaced it", async () => {
	await fc.assert(
		fc.property(fc.array(anyStep), (steps) => {
			let state: SectionWorkState<Write> = initialSectionWorkState;
			const started: symbol[] = [];
			let running = null as Work | null;

			for (const step of steps) {
				if (typeof step === "object") {
					const task = started.at(-1 - step.ago);
					if (!task) continue;

					const isRunning = task === running?.task;
					expect(mayFillField(state, task)).toBe(isRunning && !running!.isEdited);

					const next: SectionWorkState<Write> = sectionWorkReducer(
						state,
						step.hasFailed ? { message: "No", task, type: "failed" } : { task, type: "succeeded" },
					);
					if (isRunning) running = null;
					else expect(next).toBe(state);
					state = next;
				} else if (step === "edit") {
					state = sectionWorkReducer(state, { type: "edited" });
					// An edit drops a read, and a write goes on without filling the field
					running = running?.isWrite ? { ...running, isEdited: true } : null;
				} else {
					const task = Symbol(step);
					const next: SectionWorkState<Write> = sectionWorkReducer(
						state,
						step === "read" ? { task, type: "readStarted" } : { task, type: "writeStarted", write: "saving" },
					);

					if (running?.isWrite || (running && step === "read")) {
						expect(next).toBe(state);
					} else {
						started.push(task);
						running = { isEdited: false, isWrite: step === "write", task };
					}

					state = next;
				}

				expect(state.status === "reading" || state.status === "writing" ? state.task : null).toBe(
					running?.task ?? null,
				);
			}
		}),
	);
});
