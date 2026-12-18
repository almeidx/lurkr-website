import { MAX_API_KEYS } from "@/modules/profile/limits.ts";

/** Where the dialog that creates an API key is. `created` is the only time the key is shown: the API never returns it again. */
export type CreateApiKeyFlow =
	| { readonly step: "closed" }
	| { readonly step: "form" }
	| { readonly step: "creating" }
	| { readonly key: string; readonly step: "created" };

export type CreateApiKeyEvent =
	| { readonly keyCount: number; readonly type: "open" }
	| { readonly type: "submit" }
	| { readonly key: string; readonly type: "created" }
	| { readonly type: "failed" }
	| { readonly type: "close" };

export const initialCreateApiKeyFlow: CreateApiKeyFlow = { step: "closed" };

export function canCreateApiKey(keyCount: number) {
	return keyCount < MAX_API_KEYS;
}

/**
 * An event that does not apply to the current step returns the same flow. The number of keys only matters to `open`, so
 * the list reaching its limit never ends a flow that has started, and `close` does nothing while the request is out, as
 * its key could then never be shown.
 */
export function createApiKeyFlowReducer(flow: CreateApiKeyFlow, event: CreateApiKeyEvent): CreateApiKeyFlow {
	switch (event.type) {
		case "open":
			return flow.step === "closed" && canCreateApiKey(event.keyCount) ? { step: "form" } : flow;
		case "submit":
			return flow.step === "form" ? { step: "creating" } : flow;
		case "created":
			return flow.step === "creating" ? { key: event.key, step: "created" } : flow;
		case "failed":
			return flow.step === "creating" ? { step: "form" } : flow;
		case "close":
			return flow.step === "creating" ? flow : initialCreateApiKeyFlow;
	}
}
