import { describe, expect, it } from "vitest";
import { fieldColumns, renderEmbed } from "@/utils/embed-preview.ts";
import { templateView } from "@/utils/message-template.ts";

const ICON = "https://cdn.discordapp.com/icons/1/abcdef.webp";

const view = templateView(
	["{guild.icon}", "{guild.name}", "{user.username}", "{user.id}", "{level}", "{xp}"].map((name) => ({
		description: "",
		example: "",
		name,
	})),
	{
		"{guild.icon}": ICON,
		"{guild.name}": "Test Guild",
		"{level}": "5",
		"{user.id}": "42",
		"{user.username}": "TestUser",
		"{xp}": "1,000",
	},
	{ level: 5 },
);

describe("renderEmbed", () => {
	// The case of the bot's `templates.test.ts`
	it("renders the templates of every part", () => {
		expect(
			renderEmbed(
				{
					author: { icon_url: "{guild.icon}", name: "{guild.name}" },
					color: 3_447_003,
					description: "{user.username} has reached level {level}!",
					fields: [
						{ inline: true, name: "XP", value: "{xp}" },
						{ inline: true, name: "Guild", value: "{guild.name}" },
					],
					footer: { text: "User ID: {user.id}" },
					image: { url: "{guild.icon}" },
					thumbnail: { url: "{guild.icon}" },
					title: "Level Up!",
				},
				view,
			),
		).toEqual({
			authorIcon: ICON,
			authorName: "Test Guild",
			authorUrl: "",
			color: 3_447_003,
			description: "TestUser has reached level 5!",
			fields: [
				{ inline: true, name: "XP", value: "1,000" },
				{ inline: true, name: "Guild", value: "Test Guild" },
			],
			footerIcon: "",
			footerText: "User ID: 42",
			image: ICON,
			thumbnail: ICON,
			title: "Level Up!",
			url: "",
		});
	});

	it("drops a link that is no web address once rendered", () => {
		const embed = renderEmbed(
			{
				author: { icon_url: "{user.unknown}", name: "a", url: "ftp://example.com/a" },
				image: { url: "example.com/a.png" },
				thumbnail: { url: `https://example.com/${"a".repeat(2048)}` },
				title: "t",
				url: "https://example.com/{user.id}",
			},
			view,
		);

		expect(embed).toMatchObject({
			authorIcon: "",
			authorUrl: "",
			image: "",
			thumbnail: "",
			url: "https://example.com/42",
		});
	});

	it("cuts a text that is over its limit once rendered", () => {
		const embed = renderEmbed(
			{ fields: [{ name: "n", value: "{level}".repeat(1025) }], title: "{xp}".repeat(60) },
			view,
		);

		expect(embed?.title).toHaveLength(256);
		expect(embed?.title.endsWith("…")).toBe(true);
		expect(embed?.fields[0]?.value).toBe(`${"5".repeat(1023)}…`);
	});

	it("is no embed when nothing is left in it", () => {
		expect(renderEmbed({}, view)).toBeNull();
		expect(renderEmbed({ color: 1 }, view)).toBeNull();
		expect(renderEmbed({ description: "{#level.10}Level 10!{/level.10}", title: "{user.unknown}" }, view)).toBeNull();
		expect(renderEmbed({ image: { url: "not a link" } }, view)).toBeNull();
		expect(renderEmbed({ thumbnail: { url: ICON } }, view)).not.toBeNull();
	});

	it("is no embed with more text than Discord takes", () => {
		const fields = Array.from({ length: 3 }, () => ({ name: "n", value: "v".repeat(1024) }));

		expect(renderEmbed({ description: "d".repeat(2925), fields }, view)).not.toBeNull();
		expect(renderEmbed({ description: "d".repeat(2926), fields }, view)).toBeNull();
	});
});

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
