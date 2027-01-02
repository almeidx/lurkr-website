import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
	initialTooltipState,
	type TooltipEvent,
	tooltipReducer,
	type TooltipState,
} from "@/components/tooltip-state.ts";

type EventType = TooltipEvent["type"];

const MOUSE_EVENTS = ["entered", "left", "delayPassed"] as const;

const events = (...types: readonly EventType[]) => fc.array(fc.constantFrom(...types));
const anyHistory = events(...MOUSE_EVENTS, "shown", "focused", "dismissed", "pressStarted");

function run(types: readonly EventType[], from: TooltipState = initialTooltipState) {
	return types.reduce((state, type) => tooltipReducer(state, { type }), from);
}

describe("a tooltip, whatever happened to it before", () => {
	it("stays closed after a dismissal until something asks for it again", async () => {
		await fc.assert(
			fc.property(anyHistory, events("left", "delayPassed", "pressStarted"), (history, later) => {
				expect(run([...history, "dismissed", ...later]).status).toBe("closed");
			}),
		);
	});

	it("does not open under a press that started before it was on screen", async () => {
		await fc.assert(
			fc.property(anyHistory, events("delayPassed"), (history, delays) => {
				const before = run(history);
				fc.pre(before.status === "closed" || before.status === "opening");

				expect(run(["pressStarted", ...delays], before).status).toBe("closed");
			}),
		);
	});

	it("stays open under the keyboard's focus, wherever the mouse goes", async () => {
		await fc.assert(
			fc.property(anyHistory, events(...MOUSE_EVENTS, "pressStarted"), (history, later) => {
				expect(run([...history, "focused", ...later]).status).toBe("held");
			}),
		);
	});
});
