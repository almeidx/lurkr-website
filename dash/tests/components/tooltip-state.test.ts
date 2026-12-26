import { describe, expect, it } from "vitest";
import { initialTooltipState, type TooltipEvent, tooltipReducer } from "@/components/tooltip-state.ts";

function after(...types: TooltipEvent["type"][]) {
	return types.reduce((state, type) => tooltipReducer(state, { type }), initialTooltipState).status;
}

describe("tooltipReducer", () => {
	it("opens for a mouse that rests, not for one that passes over", () => {
		expect(after("entered")).toBe("opening");
		expect(after("entered", "delayPassed")).toBe("open");
		expect(after("entered", "left")).toBe("closed");
	});

	it("stays open when the mouse moves from the trigger onto the content", () => {
		expect(after("entered", "delayPassed", "left", "entered")).toBe("open");
		expect(after("entered", "delayPassed", "left", "entered", "left", "delayPassed")).toBe("closed");
	});

	it("opens at once for a press or the keyboard's focus, whatever the mouse had started", () => {
		expect(after("shown")).toBe("open");
		expect(after("entered", "shown")).toBe("open");
		expect(after("entered", "delayPassed", "left", "shown")).toBe("open");
	});

	it("closes at once when dismissed, whatever the mouse had started", () => {
		expect(after("shown", "dismissed")).toBe("closed");
		expect(after("entered", "dismissed")).toBe("closed");
		expect(after("entered", "delayPassed", "left", "dismissed")).toBe("closed");
	});

	it("does not open under a press that started before it, so that the end of the press opens it", () => {
		expect(after("entered", "pressStarted", "delayPassed")).toBe("closed");
		expect(after("entered", "pressStarted", "delayPassed", "shown")).toBe("open");
	});

	it("stays open while pressed, for the end of the press to close it or a press on the content to keep it", () => {
		expect(after("shown", "pressStarted")).toBe("open");
	});

	it("stays open when the mouse comes over a tooltip the keyboard opened", () => {
		expect(after("shown", "entered")).toBe("open");
	});

	it("ignores a delay that ends after something else settled it", () => {
		expect(after("entered", "dismissed", "delayPassed")).toBe("closed");
		expect(after("entered", "delayPassed", "left", "entered", "delayPassed")).toBe("open");
	});

	it("stays closed when the mouse leaves after a dismissal", () => {
		expect(after("entered", "delayPassed", "dismissed", "left")).toBe("closed");
	});
});
