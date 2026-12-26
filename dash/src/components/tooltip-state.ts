/**
 * What the tooltip is doing. `closing` is still on screen: a mouse has left, and may yet come back. `held` is open for
 * the keyboard's focus on the trigger, so a mouse that comes and goes does not close it.
 */
export type TooltipState =
	| { readonly status: "closed" }
	| { readonly status: "opening" }
	| { readonly status: "open" }
	| { readonly status: "held" }
	| { readonly status: "closing" };

export type TooltipEvent =
	/** A mouse came over the trigger or the content, or went off them */
	| { readonly type: "entered" }
	| { readonly type: "left" }
	/** Asked for outright, by a press, or with the keyboard's focus on the trigger */
	| { readonly type: "shown" }
	| { readonly type: "focused" }
	| { readonly type: "dismissed" }
	/** On the trigger or the content. A press on the trigger toggles the tooltip only when it ends */
	| { readonly type: "pressStarted" }
	/** The time to spend `opening` or `closing` is over */
	| { readonly type: "delayPassed" };

export const initialTooltipState: TooltipState = { status: "closed" };

export function tooltipReducer(state: TooltipState, event: TooltipEvent): TooltipState {
	switch (event.type) {
		case "entered":
			if (state.status === "closed") return { status: "opening" };
			return state.status === "closing" ? { status: "open" } : state;

		case "left":
			if (state.status === "opening") return { status: "closed" };
			return state.status === "open" ? { status: "closing" } : state;

		case "shown":
			return state.status === "open" ? state : { status: "open" };

		case "focused":
			return state.status === "held" ? state : { status: "held" };

		case "dismissed":
			return state.status === "closed" ? state : { status: "closed" };

		case "pressStarted":
			// Opening under the press would have its end close the tooltip again
			return state.status === "opening" ? { status: "closed" } : state;

		case "delayPassed":
			if (state.status === "opening") return { status: "open" };
			return state.status === "closing" ? { status: "closed" } : state;
	}
}
