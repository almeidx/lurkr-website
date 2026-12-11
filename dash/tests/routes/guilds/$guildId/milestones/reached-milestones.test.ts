import { parse } from "valibot";
import { describe, expect, it } from "vitest";
import {
	milestonesRequest,
	milestonesSearchSchema,
	nextMilestonesSearch,
	parseMilestoneSearch,
} from "@/routes/guilds/$guildId/milestones/-reached-milestones.ts";

const firstPage = { order: undefined, page: undefined, q: undefined, sort: undefined };

describe("milestones search params", () => {
	it("leaves every default out", () => {
		expect(parse(milestonesSearchSchema, {})).toEqual(firstPage);
		expect(parse(milestonesSearchSchema, { order: "desc", page: 1, q: "", sort: "count" })).toEqual(firstPage);
	});

	it("keeps what is not the default", () => {
		expect(parse(milestonesSearchSchema, { order: "asc", page: 3, q: "mossy", sort: "date" })).toEqual({
			order: "asc",
			page: 3,
			q: "mossy",
			sort: "date",
		});
	});

	it.each([
		["an unknown sort", { sort: "member" }],
		["an unknown order", { order: "up" }],
		["page 0", { page: 0 }],
		["a negative page", { page: -2 }],
		["a fractional page", { page: 1.5 }],
		["a page that is not a number", { page: "two" }],
		["a search that is not text", { q: { userId: "1" } }],
		["a search of spaces", { q: "   " }],
	])("reads %s as the default", (_case, search) => {
		expect(parse(milestonesSearchSchema, search)).toEqual(firstPage);
	});

	it("reads a search the URL holds as a number", () => {
		expect(parse(milestonesSearchSchema, { q: 4200 }).q).toBe("4200");
	});

	it("drops a number too large to be read exactly, as a user ID typed into the URL is", () => {
		expect(parse(milestonesSearchSchema, { q: JSON.parse("900000000000000101") }).q).toBeUndefined();
	});

	it("trims the search", () => {
		expect(parse(milestonesSearchSchema, { q: "  4200 " }).q).toBe("4200");
	});

	it("goes back to the first page, leaving it out of the URL", () => {
		const search = parse(milestonesSearchSchema, { page: 3, q: "4200", sort: "date" });

		expect(nextMilestonesSearch(search, { order: "asc", page: 1 })).toEqual({
			order: "asc",
			page: undefined,
			q: "4200",
			sort: "date",
		});
	});
});

describe("parseMilestoneSearch", () => {
	it.each([undefined, "", "   "])("has no filter for %j", (text) => {
		expect(parseMilestoneSearch(text)).toEqual({ kind: "none" });
	});

	it.each([
		["1", 1],
		["4200", 4200],
		["4,200", 4200],
		["25000000", 25_000_000],
		["25,000,000", 25_000_000],
		[" 600 ", 600],
	])("reads %j as a milestone", (text, count) => {
		expect(parseMilestoneSearch(text)).toEqual({ count, kind: "milestone" });
	});

	it.each(["10000000000000000", "900000000000000101", "9000000000000000000"])("reads %s as a member", (text) => {
		expect(parseMilestoneSearch(text)).toEqual({ kind: "member", userId: text });
	});

	it.each([
		["0", "a milestone below the first"],
		["25000001", "a milestone past the highest"],
		["1000000000000000", "16 digits"],
		["10000000000000000000", "20 digits"],
		["01000000000000000", "a user ID with a leading zero"],
		["-100", "a negative number"],
		["4.5", "a fraction"],
		["42,00", "misplaced separators"],
		["mossy", "a name"],
		["@mossy.fern", "a username"],
	])("rejects %j, %s", (text) => {
		expect(parseMilestoneSearch(text)).toEqual({ kind: "invalid" });
	});
});

describe("milestonesRequest", () => {
	it("asks for the first page by milestone, highest first, by default", () => {
		expect(milestonesRequest(parse(milestonesSearchSchema, {}), { kind: "none" })).toEqual({
			order: "desc",
			page: 1,
			sort: "count",
		});
	});

	it("asks for the page and sort in the URL", () => {
		const search = parse(milestonesSearchSchema, { order: "asc", page: 2, sort: "date" });

		expect(milestonesRequest(search, { kind: "none" })).toEqual({ order: "asc", page: 2, sort: "date" });
	});

	it("asks for one milestone", () => {
		expect(milestonesRequest(parse(milestonesSearchSchema, {}), { count: 4200, kind: "milestone" })).toEqual({
			count: 4200,
			order: "desc",
			page: 1,
			sort: "count",
		});
	});

	it("asks for the milestones of one member", () => {
		const search = parse(milestonesSearchSchema, { sort: "date" });

		expect(milestonesRequest(search, { kind: "member", userId: "900000000000000101" })).toEqual({
			order: "desc",
			page: 1,
			sort: "date",
			userId: "900000000000000101",
		});
	});
});
