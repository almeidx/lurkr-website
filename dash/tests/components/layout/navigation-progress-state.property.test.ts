import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	initialNavigationProgressState,
	navigationProgressReducer,
	type NavigationProgressState,
} from "@/components/layout/navigation-progress-state.ts";

// A number is the timer of the state that was entered that many states ago
const anyHistory = fc.array(fc.oneof(fc.constantFrom("resolved", "started"), fc.nat(5)));

/** Every state the history went through, the current one last. */
function statesAfter(history: readonly (number | "resolved" | "started")[]) {
	const states: NavigationProgressState[] = [initialNavigationProgressState];

	for (const step of history) {
		const current = states.at(-1)!;
		const next = navigationProgressReducer(
			current,
			typeof step === "number" ? { state: states.at(-1 - step) ?? current, type: "expired" } : { type: step },
		);
		if (next !== current) states.push(next);
	}

	return states;
}

it("announces every navigation by its own timer, whatever it replaced", async () => {
	await fc.assert(
		fc.property(anyHistory, (history) => {
			const earlier = statesAfter(history);
			const loading = navigationProgressReducer(earlier.at(-1)!, { type: "started" });

			for (const state of earlier) {
				expect(navigationProgressReducer(loading, { state, type: "expired" })).toBe(loading);
			}

			expect(navigationProgressReducer(loading, { state: loading, type: "expired" })).toEqual({ status: "announced" });
		}),
	);
});
