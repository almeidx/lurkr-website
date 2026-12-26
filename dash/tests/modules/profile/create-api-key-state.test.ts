import { describe, expect, it } from "vitest";
import {
	type CreateApiKeyEvent,
	createApiKeyReducer,
	type CreateApiKeyState,
	initialCreateApiKeyState,
} from "@/modules/profile/create-api-key-state.ts";

const created: CreateApiKeyState = { key: "lurkr_secret", status: "created" };

function run(state: CreateApiKeyState, ...events: CreateApiKeyEvent[]) {
	return events.reduce(createApiKeyReducer, state);
}

describe("createApiKeyReducer", () => {
	it("shows the key of a created API key until the dialog is closed", () => {
		const state = run(
			initialCreateApiKeyState,
			{ type: "open" },
			{ type: "submit" },
			{ key: "lurkr_secret", type: "created" },
		);

		expect(state).toEqual(created);
		expect(run(state, { type: "close" })).toEqual({ status: "closed" });
	});

	it.each<CreateApiKeyEvent>([
		{ type: "open" },
		{ type: "submit" },
		{ key: "lurkr_other", type: "created" },
		{ type: "failed" },
	])("keeps the key on $type", (event) => {
		expect(run(created, event)).toBe(created);
	});

	it("stays open while creating, so a key that was created is always shown", () => {
		expect(run({ status: "creating" }, { type: "close" }, { key: "lurkr_secret", type: "created" })).toEqual(created);
	});

	it("returns to the form when the create fails, from where it can be closed", () => {
		const failed = run({ status: "creating" }, { type: "failed" });

		expect(failed).toEqual({ status: "form" });
		expect(run(failed, { type: "close" })).toEqual({ status: "closed" });
	});
});
