import { describe, expect, it } from "vitest";
import { fieldColumns } from "../../../../../src/modules/dashboard/messages/preview/field-columns.ts";

describe("fieldColumns", () => {
	const columns = (inline: string) => fieldColumns(inline.split("").map((field) => ({ inline: field === "i" })));

	it.each([
		["", []],
		["b", ["1 / 13"]],
		["i", ["1 / 13"]],
		["ii", ["1 / 7", "7 / 13"]],
		["iii", ["1 / 5", "5 / 9", "9 / 13"]],
		["iiii", ["1 / 5", "5 / 9", "9 / 13", "1 / 13"]],
		["iiiii", ["1 / 5", "5 / 9", "9 / 13", "1 / 7", "7 / 13"]],
		["ibiib", ["1 / 13", "1 / 13", "1 / 7", "7 / 13", "1 / 13"]],
	])("lays the fields %j out as Discord does", (inline, expected) => {
		expect(columns(inline)).toEqual(expected);
	});
});
