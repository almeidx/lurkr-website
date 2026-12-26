import type { AutocompleteQuery } from "@/modules/dashboard/messages/message-tokens.ts";

// A query with what can continue it after the caret. As `findAutocompleteQuery` has it: another trigger ends each, a dot
// is only in the name of a placeholder, and a space only inside the name of a role
const QUERY_TEXT = /^(?::\w*|\{[\w.]*|@(?:[^\s:@{][^\n:@{]*)?)/;

export const initialAutocompleteState: AutocompleteState = { dismissed: null, status: "closed" };

export function autocompleteReducer(state: AutocompleteState, event: AutocompleteEvent): AutocompleteState {
	switch (event.type) {
		case "updated": {
			const { message, query } = event;
			// Wherever the caret is, also in another query: only an edit of the dismissed one ends its dismissal
			const dismissed =
				state.dismissed && queryText(message, state.dismissed.start) === state.dismissed.text ? state.dismissed : null;

			if (!query || query.start === dismissed?.start) {
				return state.status === "closed" && state.dismissed === dismissed ? state : { dismissed, status: "closed" };
			}

			if (state.status === "open" && isSameQuery(state.query, query)) {
				return state.dismissed === dismissed ? state : { ...state, dismissed };
			}

			return { dismissed, index: 0, isPointed: false, query, status: "open" };
		}

		case "moved": {
			if (state.status !== "open") return state;

			const index = Math.min(state.index, event.count - 1);
			return { ...state, index: (index + event.step + event.count) % event.count, isPointed: false };
		}

		case "hovered":
			return state.status === "open" && state.index !== event.index
				? { ...state, index: event.index, isPointed: true }
				: state;

		case "dismissed": {
			if (state.status !== "open") return state;

			const { start } = state.query;
			return { dismissed: { start, text: queryText(event.message, start) }, status: "closed" };
		}

		case "blurred":
			return state.status === "open" ? { dismissed: state.dismissed, status: "closed" } : state;
	}
}

function isSameQuery(a: AutocompleteQuery, b: AutocompleteQuery) {
	return a.start === b.start && a.trigger === b.trigger && a.query === b.query;
}

function queryText(message: string, start: number): string {
	return QUERY_TEXT.exec(message.slice(start))?.[0] ?? "";
}

// `open` says that the caret is in a query that is not dismissed: the menu shows once there are suggestions for it, and
// they can load late. The last dismissal is held in both, as the caret can go through other queries and come back.
export type AutocompleteState =
	| {
			readonly dismissed: DismissedQuery | null;
			readonly index: number;
			// Whether the pointer chose the index, and the option is where the user sees it
			readonly isPointed: boolean;
			readonly query: AutocompleteQuery;
			readonly status: "open";
	  }
	| { readonly dismissed: DismissedQuery | null; readonly status: "closed" };

// `start` is an offset in the whole message: the node the trigger character is in is replaced when its style changes
interface DismissedQuery {
	readonly start: number;
	readonly text: string;
}

export type AutocompleteEvent =
	| { readonly count: number; readonly step: number; readonly type: "moved" }
	| { readonly index: number; readonly type: "hovered" }
	| { readonly message: string; readonly query: AutocompleteQuery | null; readonly type: "updated" }
	| { readonly message: string; readonly type: "dismissed" }
	| { readonly type: "blurred" };
