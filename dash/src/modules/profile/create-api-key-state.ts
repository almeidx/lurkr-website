/** Where the dialog that creates an API key is. `created` is the only time the key is shown: the API never returns it again. */
export type CreateApiKeyState =
	| { readonly status: "closed" }
	| { readonly status: "form" }
	| { readonly status: "creating" }
	| { readonly key: string; readonly status: "created" };

export type CreateApiKeyEvent =
	| { readonly type: "open" }
	| { readonly type: "submit" }
	| { readonly key: string; readonly type: "created" }
	| { readonly type: "failed" }
	| { readonly type: "close" };

export const initialCreateApiKeyState: CreateApiKeyState = { status: "closed" };

/**
 * An event that does not apply to the current state returns the same state. `close` does nothing while the request is
 * out, as its key could then never be shown.
 */
export function createApiKeyReducer(state: CreateApiKeyState, event: CreateApiKeyEvent): CreateApiKeyState {
	switch (event.type) {
		case "open":
			return state.status === "closed" ? { status: "form" } : state;
		case "submit":
			return state.status === "form" ? { status: "creating" } : state;
		case "created":
			return state.status === "creating" ? { key: event.key, status: "created" } : state;
		case "failed":
			return state.status === "creating" ? { status: "form" } : state;
		case "close":
			return state.status === "creating" ? state : initialCreateApiKeyState;
	}
}
