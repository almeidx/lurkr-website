import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	type AutocompleteEvent,
	autocompleteReducer,
	initialAutocompleteState,
} from "@/modules/dashboard/messages/editor/autocomplete-state.ts";
import { findAutocompleteQuery } from "@/modules/dashboard/messages/message-tokens.ts";

const anyMessage = fc.string({ maxLength: 20, minLength: 1, unit: anyCharacterOf("{@:<gu. \n") });

function caretAt(message: string, caret: number): AutocompleteEvent {
	return { message, query: findAutocompleteQuery(message.slice(0, caret)), type: "updated" };
}

it("keeps a dismissed menu away while only the caret and the focus move", async () => {
	await fc.assert(
		fc.property(anyMessage, fc.nat(), fc.array(fc.option(fc.nat())), (message, chosen, moves) => {
			const carets = Array.from(message, (_, index) => index + 1);
			const inQuery = carets.filter((caret) => findAutocompleteQuery(message.slice(0, caret)));
			fc.pre(inQuery.length > 0);

			const caret = inQuery[chosen % inQuery.length]!;
			const { start } = findAutocompleteQuery(message.slice(0, caret))!;
			let state = [caretAt(message, caret), { message, type: "dismissed" } as const].reduce(
				autocompleteReducer,
				initialAutocompleteState,
			);

			for (const move of moves) {
				state = autocompleteReducer(
					state,
					move === null ? { type: "blurred" } : caretAt(message, move % (message.length + 1)),
				);
				expect(state.status === "open" && state.query.start === start).toBe(false);
			}
		}),
	);
});
