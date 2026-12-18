import { describe, expect, it } from "vitest";
import {
	type CreateApiKeyEvent,
	type CreateApiKeyFlow,
	createApiKeyFlowReducer,
	initialCreateApiKeyFlow,
} from "@/modules/profile/create-api-key-flow.ts";
import { MAX_API_KEYS } from "@/modules/profile/limits.ts";

const created: CreateApiKeyFlow = { key: "lurkr_secret", step: "created" };

function run(flow: CreateApiKeyFlow, ...events: CreateApiKeyEvent[]) {
	return events.reduce(createApiKeyFlowReducer, flow);
}

describe("createApiKeyFlowReducer", () => {
	it("shows the key of a created API key", () => {
		expect(
			run(
				initialCreateApiKeyFlow,
				{ keyCount: 0, type: "open" },
				{ type: "submit" },
				{ key: "lurkr_secret", type: "created" },
			),
		).toEqual(created);
	});

	it("does not open at the limit of keys", () => {
		expect(run(initialCreateApiKeyFlow, { keyCount: MAX_API_KEYS - 1, type: "open" })).toEqual({ step: "form" });
		expect(run(initialCreateApiKeyFlow, { keyCount: MAX_API_KEYS, type: "open" })).toEqual({ step: "closed" });
	});

	it("keeps the key on screen when the list reaches the limit", () => {
		expect(run(created, { keyCount: MAX_API_KEYS, type: "open" })).toBe(created);
	});

	it.each<CreateApiKeyEvent>([
		{ keyCount: MAX_API_KEYS, type: "open" },
		{ type: "submit" },
		{ key: "lurkr_other", type: "created" },
		{ type: "failed" },
	])("only drops the key on a close, not on $type", (event) => {
		expect(run(created, event)).toBe(created);
		expect(run(created, { type: "close" })).toEqual({ step: "closed" });
	});

	it("does not start a second create on a submit while creating", () => {
		const creating = run({ step: "form" }, { type: "submit" });

		expect(creating).toEqual({ step: "creating" });
		expect(run(creating, { type: "submit" })).toBe(creating);
	});

	it("returns to the form when the create fails", () => {
		expect(run({ step: "creating" }, { type: "failed" })).toEqual({ step: "form" });
	});

	it("stays open while creating, so a key that was created is always shown", () => {
		expect(run({ step: "creating" }, { type: "close" }, { key: "lurkr_secret", type: "created" })).toEqual(created);
	});

	it("ignores a create that settles after the flow moved on", () => {
		expect(run({ step: "form" }, { key: "lurkr_secret", type: "created" })).toEqual({ step: "form" });
		expect(run({ step: "closed" }, { type: "failed" })).toEqual({ step: "closed" });
	});
});
