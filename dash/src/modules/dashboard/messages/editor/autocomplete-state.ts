import type { AutocompleteQuery } from "@/modules/dashboard/messages/message-tokens.ts";

// The trigger character and what can continue its query, on both sides of the caret
const QUERY_TEXT = /^(?:@.*|[:{][\w.]*)/;

export const initialAutocompleteState: AutocompleteState = { status: "closed" };

export function autocompleteReducer(state: AutocompleteState, event: AutocompleteEvent): AutocompleteState {
	switch (event.type) {
		case "updated": {
			const { message, query } = event;

			// A query ends at the caret: the text around it tells an edit from a move of the caret, even out of the query
			if (
				state.status === "dismissed" &&
				(!query || query.start === state.start) &&
				queryText(message, state.start) === state.text
			) {
				return state;
			}

			if (!query) return initialAutocompleteState;

			return state.status === "open" && isSameQuery(state.query, query) ? state : { index: 0, query, status: "open" };
		}

		case "moved": {
			if (state.status !== "open") return state;

			const index = Math.min(state.index, event.count - 1);
			return { ...state, index: (index + event.step + event.count) % event.count };
		}

		case "hovered":
			return state.status === "open" && state.index !== event.index ? { ...state, index: event.index } : state;

		case "dismissed": {
			if (state.status !== "open") return state;

			const { start } = state.query;
			return { start, status: "dismissed", text: queryText(event.message, start) };
		}

		case "blurred":
			return state.status === "open" ? initialAutocompleteState : state;
	}
}

function isSameQuery(a: AutocompleteQuery, b: AutocompleteQuery) {
	return a.start === b.start && a.trigger === b.trigger && a.query === b.query;
}

function queryText(message: string, start: number): string {
	return QUERY_TEXT.exec(message.slice(start))?.[0] ?? "";
}

// `start` is an offset in the whole message: the node the trigger character is in is replaced when its style changes.
// `open` says that the caret is in a query: the menu shows once there are suggestions for it, and they can load late.
export type AutocompleteState =
	| { readonly index: number; readonly query: AutocompleteQuery; readonly status: "open" }
	| { readonly start: number; readonly status: "dismissed"; readonly text: string }
	| { readonly status: "closed" };

export type AutocompleteEvent =
	| { readonly count: number; readonly step: number; readonly type: "moved" }
	| { readonly index: number; readonly type: "hovered" }
	| { readonly message: string; readonly query: AutocompleteQuery | null; readonly type: "updated" }
	| { readonly message: string; readonly type: "dismissed" }
	| { readonly type: "blurred" };
