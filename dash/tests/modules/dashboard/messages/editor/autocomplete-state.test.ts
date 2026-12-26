import { describe, expect, it } from "vitest";
import {
	type AutocompleteEvent,
	autocompleteReducer,
	initialAutocompleteState,
} from "@/modules/dashboard/messages/editor/autocomplete-state.ts";
import { findAutocompleteQuery } from "@/modules/dashboard/messages/message-tokens.ts";

// An editor update, with the caret at the `|`
function at(marked: string): AutocompleteEvent {
	const caret = marked.indexOf("|");
	const message = marked.replaceAll("|", "");
	return { message, query: findAutocompleteQuery(message.slice(0, caret)), type: "updated" };
}

const dismiss = (message: string): AutocompleteEvent => ({ message, type: "dismissed" });
const after = (...events: AutocompleteEvent[]) => events.reduce(autocompleteReducer, initialAutocompleteState);

describe("a dismissed menu", () => {
	const dismissedAt = (marked: string) => after(at(marked), dismiss(marked.replaceAll("|", "")));
	const dismissed = dismissedAt("a {gu|");

	it.each([
		["the caret moves inside the query", [at("a {g|u"), at("a {gu|")]],
		["the caret was inside the query and moves", [at("a {gu|"), at("a {|gu")], "a {g|u"],
		["the caret leaves the query and comes back", [at("|a {gu"), at("a {gu|")]],
		["the editor is blurred and focused", [{ type: "blurred" }, at("a {gu|")]],
		["the message goes on after the query", [at("a {gu b|"), at("a {gu| b")]],
		["a dot ends an emoji's name", [at("a :so.|"), at("a :so|.")], "a :so|"],
		["a space after a bare @ ends it", [at("a @ |"), at("a @| ")], "a @|"],
		["a query after a role's name is typed on", [at("@Role| {gui")], "@Role| {gu"],
	] satisfies [string, AutocompleteEvent[], string?][])("stays away when %s", (_, events, start = "a {gu|") => {
		const state = dismissedAt(start);
		for (const event of events) expect(autocompleteReducer(state, event)).toBe(state);
	});

	it.each([
		["text after an @, which has no suggestions", "@here {gu|", "@here |{gu", "@here {gu|"],
		["an @ on the line above", "@here\n{gu|", "@he|re\n{gu", "@here\n{gu|"],
		["a query after it, which is typed on", "{gu|", "{gu {us|", "{gu| {us"],
	])("stays away when the caret comes back from %s", (_, start, elsewhere, back) => {
		const through = autocompleteReducer(dismissedAt(start), at(elsewhere));

		expect(through.status).toBe("open");
		expect(autocompleteReducer(through, at(back)).status).toBe("closed");
		expect([{ type: "blurred" } as const, at(back)].reduce(autocompleteReducer, through).status).toBe("closed");
	});

	it.each([
		["the query is typed on", [at("a {gui|")]],
		["a query with a dot is typed on", [at("a {user.t|"), dismiss("a {user.t"), at("a {user.ta|")]],
		["the query is shortened", [at("a {g|")]],
		["the query is edited before its end", [at("a {gx|u")]],
		["the query moves", [at("ab| {gu"), at("ab {gu|")]],
		["the caret goes to another query", [at("a {gu {gu|")]],
		["the query is removed and typed again", [at("a |"), at("a {gu|")]],
	] satisfies [string, AutocompleteEvent[]][])("comes back when %s", (_, events) => {
		expect(events.reduce(autocompleteReducer, dismissed)).toMatchObject({ index: 0, status: "open" });
	});

	it("comes back for a role's name typed on after a space", () => {
		const role = after(at("@Role |"), dismiss("@Role "));

		expect(autocompleteReducer(role, at("@Rol|e "))).toBe(role);
		expect(autocompleteReducer(role, at("@Role B|")).status).toBe("open");
	});

	it("comes back when the query was deleted from another one and pasted again", () => {
		const pasted = [at("{us| {gu"), at("{us|"), at("{us {gu|")].reduce(autocompleteReducer, dismissedAt("{us {gu|"));

		expect(pasted.status).toBe("open");
	});

	it("comes back when the query was edited while the caret is in another", () => {
		const edited = [at("{gu {us|"), at("{gx {us|"), at("{gx| {us")].reduce(autocompleteReducer, dismissedAt("{gu|"));

		expect(edited.status).toBe("open");
	});

	it("does not take the keys of a menu that is gone", () => {
		expect(autocompleteReducer(dismissed, { count: 5, step: 1, type: "moved" })).toBe(dismissed);
		expect(autocompleteReducer(dismissed, { index: 1, type: "hovered" })).toBe(dismissed);
	});
});

describe("the active suggestion", () => {
	const last = after(at("{|"), { count: 10, step: -1, type: "moved" });

	it("wraps around both ends", () => {
		expect(last).toMatchObject({ index: 9 });
		expect(autocompleteReducer(last, { count: 10, step: 1, type: "moved" })).toMatchObject({ index: 0 });
	});

	it("moves from the last one shown when the list has shrunk", () => {
		expect(autocompleteReducer(last, { count: 3, step: -1, type: "moved" })).toMatchObject({ index: 1 });
	});

	it("is scrolled to after a key and with another query, but not under the pointer", () => {
		const pointed = autocompleteReducer(last, { index: 5, type: "hovered" });

		expect(pointed).toMatchObject({ index: 5, isPointed: true });
		expect(autocompleteReducer(pointed, { count: 10, step: 1, type: "moved" })).toMatchObject({ isPointed: false });
		expect(autocompleteReducer(pointed, at("{u|"))).toMatchObject({ isPointed: false });
	});

	it("stays through an update that leaves the query alone, and starts over with another query", () => {
		expect(autocompleteReducer(last, at("{|"))).toBe(last);
		expect(autocompleteReducer(last, at("{u|"))).toMatchObject({ index: 0 });
	});
});

it("closes on a blur, and opens again with the caret still in the query", () => {
	const blurred = after(at("{gu|"), { type: "blurred" });

	expect(blurred.status).toBe("closed");
	expect(autocompleteReducer(blurred, at("{gu|")).status).toBe("open");
});

it("keeps the same state for what is typed outside a query, which renders nothing", () => {
	expect(autocompleteReducer(initialAutocompleteState, at("hello|"))).toBe(initialAutocompleteState);
});
