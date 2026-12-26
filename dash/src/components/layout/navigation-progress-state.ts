/** `announced` is a navigation still loading after the delay that keeps quick ones from being announced. */
export type NavigationProgressState =
	| { readonly status: "announced" }
	| { readonly status: "done" }
	| { readonly status: "idle" }
	| { readonly status: "loading" };

export type NavigationProgressEvent =
	/** The time `state` lasts is over. */
	| { readonly state: NavigationProgressState; readonly type: "expired" }
	| { readonly type: "resolved" }
	| { readonly type: "started" };

export const initialNavigationProgressState: NavigationProgressState = { status: "idle" };

export function navigationProgressReducer(
	state: NavigationProgressState,
	event: NavigationProgressEvent,
): NavigationProgressState {
	switch (event.type) {
		case "started":
			// A new object even while another navigation is loading: the timer belongs to the object, so it starts over
			return { status: "loading" };
		case "resolved":
			return state.status === "loading" || state.status === "announced" ? { status: "done" } : state;
		case "expired":
			// The timer of a state that was left can still fire before its effect is cleaned up
			if (event.state !== state || state.status === "idle") return state;
			return state.status === "loading" ? { status: "announced" } : initialNavigationProgressState;
	}
}
