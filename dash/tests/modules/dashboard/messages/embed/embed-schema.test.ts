import { getDotPath, safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { embedSchema } from "../../../../../src/modules/dashboard/messages/embed/embed-schema.ts";

const embed = {
	author: { icon_url: "https://example.com/icon.png", name: "Lurkr", url: "https://lurkr.gg" },
	color: 0xff7077,
	description: "{user} reached level {level}",
	fields: [{ inline: true, name: "Level", value: "{level}" }],
	footer: { icon_url: "https://example.com/footer.png", text: "Keep chatting" },
	image: { url: "https://example.com/banner.png" },
	thumbnail: { url: "https://example.com/thumbnail.png" },
	title: "Level up!",
	url: "https://lurkr.gg/levels",
};

function issuePaths(patch: Record<string, unknown>) {
	return safeParse(embedSchema, { ...embed, ...patch }).issues?.map((issue) => getDotPath(issue));
}

describe("embedSchema", () => {
	it("accepts an embed that uses every part", () => {
		expect(safeParse(embedSchema, embed).output).toEqual(embed);
	});

	it("accepts an embed with only a description", () => {
		expect(safeParse(embedSchema, { description: "{user} leveled up" }).output).toEqual({
			description: "{user} leveled up",
		});
	});

	it("accepts an embed with every text at its length limit", () => {
		const result = safeParse(embedSchema, {
			author: { name: "a".repeat(256) },
			description: "a".repeat(4096),
			fields: Array.from({ length: 25 }, () => ({ name: "a".repeat(256), value: "a".repeat(1024) })),
			footer: { text: "a".repeat(2048) },
			title: "a".repeat(256),
		});

		expect(result.success).toBe(true);
	});

	it("accepts a URL of 10 to 2048 characters", () => {
		expect(issuePaths({ url: "http://a.b" })).toBeUndefined();
		expect(issuePaths({ url: "https://lurkr.gg/".padEnd(2048, "a") })).toBeUndefined();
	});

	it("accepts the colours #000000 to #ffffff", () => {
		expect(issuePaths({ color: 0 })).toBeUndefined();
		expect(issuePaths({ color: 0xff_ff_ff })).toBeUndefined();
	});

	it.each([
		["a title over 256 characters", { title: "a".repeat(257) }, "title"],
		["a description over 4096 characters", { description: "a".repeat(4097) }, "description"],
		["more than 25 fields", { fields: Array.from({ length: 26 }, () => ({ name: "Name", value: "Value" })) }, "fields"],
		["a field without a name", { fields: [{ name: "", value: "Value" }] }, "fields.0.name"],
		["a field without a value", { fields: [{ name: "Name", value: "" }] }, "fields.0.value"],
		["a field name over 256 characters", { fields: [{ name: "a".repeat(257), value: "Value" }] }, "fields.0.name"],
		["a field value over 1024 characters", { fields: [{ name: "Name", value: "a".repeat(1025) }] }, "fields.0.value"],
		["an author without a name", { author: { name: "" } }, "author.name"],
		["an author name over 256 characters", { author: { name: "a".repeat(257) } }, "author.name"],
		["an author URL under 10 characters", { author: { name: "Lurkr", url: "http://a" } }, "author.url"],
		["an author icon URL under 10 characters", { author: { icon_url: "http://a", name: "Lurkr" } }, "author.icon_url"],
		["a footer without text", { footer: { text: "" } }, "footer.text"],
		["a footer text over 2048 characters", { footer: { text: "a".repeat(2049) } }, "footer.text"],
		["a footer icon URL under 10 characters", { footer: { icon_url: "http://a", text: "Text" } }, "footer.icon_url"],
		["a URL under 10 characters", { url: "http://a" }, "url"],
		["a URL over 2048 characters", { url: "https://lurkr.gg/".padEnd(2049, "a") }, "url"],
		["an image URL under 10 characters", { image: { url: "http://a" } }, "image.url"],
		["a thumbnail URL under 10 characters", { thumbnail: { url: "http://a" } }, "thumbnail.url"],
		["a colour above #ffffff", { color: 0x1_00_00_00 }, "color"],
		["a negative colour", { color: -1 }, "color"],
		["a fractional colour", { color: 1.5 }, "color"],
	])("rejects an embed with %s, pointing at it", (_reason, patch, path) => {
		expect(issuePaths(patch)).toEqual([path]);
	});

	it("reports every part that breaks a limit", () => {
		expect(issuePaths({ color: -1, title: "a".repeat(257) })).toEqual(["color", "title"]);
	});

	it.each([[[]], [[{ description: "{user} leveled up" }]]])("rejects the array %j", (value) => {
		expect(safeParse(embedSchema, value).issues?.map((issue) => issue.message)).toEqual(["Expected a JSON object"]);
	});
});
