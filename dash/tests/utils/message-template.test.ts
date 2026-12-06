import { describe, expect, it } from "vitest";
import { renderTemplate, templateView } from "@/utils/message-template.ts";

// The cases of the bot's `templates.test.ts`, with the values it renders them with
const USER_ID = "1234567890123456789";
const GUILD_ID = "9876543210987654321";
const AVATAR = `https://cdn.discordapp.com/avatars/${USER_ID}/abcdef.webp`;
const ICON = `https://cdn.discordapp.com/icons/${GUILD_ID}/abcdef.webp`;

const placeholder = (name: string, example = "") => ({ description: "", example, name });

const xpPlaceholders = [
	"{user}",
	"{user.avatar}",
	"{user.discriminator}",
	"{user.id}",
	"{user.tag}",
	"{user.username}",
	"{level}",
	"{xp}",
	"{roleRewardNames}",
	"{roleRewards}",
	"{roleRewardMentions}",
	"{guild}",
	"{guild.icon}",
	"{guild.id}",
	"{guild.name}",
].map((name) => placeholder(name));

function xpView(level = 5, xp = "1,000", roleRewards = ["123", "456"]) {
	const names = roleRewards.map((_, index) => `Role ${index + 1}`).join(", ");

	return templateView(
		xpPlaceholders,
		{
			"{guild.icon}": ICON,
			"{guild.id}": GUILD_ID,
			"{guild.name}": "Test Guild",
			"{guild}": "Test Guild",
			"{level}": level.toLocaleString("en"),
			"{roleRewardMentions}": roleRewards.map((id) => `<@&${id}>`).join(", "),
			"{roleRewardNames}": names,
			"{roleRewards}": names,
			"{user.avatar}": AVATAR,
			"{user.discriminator}": "0",
			"{user.id}": USER_ID,
			"{user.tag}": "TestUser",
			"{user.username}": "TestUser",
			"{user}": `<@${USER_ID}>`,
			"{xp}": xp,
		},
		{ level },
	);
}

function milestoneView(milestone = 1000) {
	return templateView(
		[
			"{user}",
			"{user.tag}",
			"{user.username}",
			"{user.discriminator}",
			"{user.id}",
			"{guild}",
			"{guild.name}",
			"{guild.id}",
			"{guild.memberCount}",
			"{guild.member_count}",
			"{milestone}",
		].map((name) => placeholder(name)),
		{
			"{guild.id}": GUILD_ID,
			"{guild.member_count}": "100",
			"{guild.memberCount}": "100",
			"{guild.name}": "Test Guild",
			"{guild}": "Test Guild",
			"{milestone}": milestone.toLocaleString("en"),
			"{user.discriminator}": "0",
			"{user.id}": USER_ID,
			"{user.tag}": "TestUser",
			"{user.username}": "TestUser",
			"{user}": `<@${USER_ID}>`,
		},
		{ milestone },
	);
}

describe("renderTemplate, as the bot's populateXpMessage", () => {
	it.each([
		[
			"{user} reached level {level} in {guild} with {xp} XP!",
			`<@${USER_ID}> reached level 5 in Test Guild with 1,000 XP!`,
		],
		[
			"{user.username}#{user.discriminator} (ID: {user.id}) has avatar: {user.avatar}",
			`TestUser#0 (ID: ${USER_ID}) has avatar: ${AVATAR}`,
		],
		[
			"Guild: {guild.name} (ID: {guild.id}) has icon: {guild.icon}",
			`Guild: Test Guild (ID: ${GUILD_ID}) has icon: ${ICON}`,
		],
		["Role rewards: {roleRewards}", "Role rewards: Role 1, Role 2"],
		["Role rewards: {roleRewardNames}", "Role rewards: Role 1, Role 2"],
		["Role rewards: {roleRewardMentions}", "Role rewards: <@&123>, <@&456>"],
	])("replaces the variables of %j", (template, expected) => {
		expect(renderTemplate(template, xpView())).toBe(expected);
	});

	it("renders a variable without a value as nothing", () => {
		expect(renderTemplate("Role rewards: {roleRewards}", xpView(5, "1,000", []))).toBe("Role rewards: ");
		expect(renderTemplate("Role rewards: {roleRewardMentions}", xpView(5, "1,000", []))).toBe("Role rewards: ");
	});

	it.each(["roleRewards", "roleRewardNames", "roleRewardMentions"])(
		"renders the section of %s when there are role rewards, and the inverted one when there are none",
		(name) => {
			const template = `{#${name}}Role Rewards: {${name}}{/${name}}{^${name}}No Role Rewards :({/${name}}`;
			const expected = name === "roleRewardMentions" ? "<@&123>, <@&456>" : "Role 1, Role 2";

			expect(renderTemplate(template, xpView())).toBe(`Role Rewards: ${expected}`);
			expect(renderTemplate(template, xpView(5, "1,000", []))).toBe("No Role Rewards :(");
		},
	);

	it("returns a template Mustache rejects as it is written", () => {
		expect(renderTemplate("{invalidSyntax", xpView())).toBe("{invalidSyntax");
	});

	it("renders the section of a level at that level alone", () => {
		const template = "{#level.10}Level 10!{/level.10}{^level.10}Other level {level}{/level.10}";

		expect(renderTemplate(template, xpView(10))).toBe("Level 10!");
		expect(renderTemplate(template, xpView(5))).toBe("Other level 5");
	});

	it("renders the sections of many levels, and nested inverted ones", () => {
		const levels = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
		const template = `${levels.map((level) => `{#level.${level}}Level ${level}!{/level.${level}}`).join("")}${levels
			.map((level) => `{^level.${level}}`)
			.join("")}Other level {level}${levels
			.toReversed()
			.map((level) => `{/level.${level}}`)
			.join("")}`;

		for (const level of levels) expect(renderTemplate(template, xpView(level))).toBe(`Level ${level}!`);
		expect(renderTemplate(template, xpView(55))).toBe("Other level 55");
	});
});

describe("renderTemplate, as the bot's populateMilestoneMessage", () => {
	it.each([
		["{user} reached milestone {milestone} in {guild}!", `<@${USER_ID}> reached milestone 1,000 in Test Guild!`],
		[
			"{user.username}#{user.discriminator} (ID: {user.id}) reached a milestone!",
			`TestUser#0 (ID: ${USER_ID}) reached a milestone!`,
		],
		[
			"Milestone in {guild.name} (ID: {guild.id}) with {guild.memberCount} members!",
			`Milestone in Test Guild (ID: ${GUILD_ID}) with 100 members!`,
		],
		["Members: {guild.member_count}", "Members: 100"],
		["{invalidSyntax", "{invalidSyntax"],
	])("renders %j", (template, expected) => {
		expect(renderTemplate(template, milestoneView())).toBe(expected);
	});

	it("renders the section of a milestone at that milestone alone", () => {
		const template =
			"{#milestone.1000}Reached 1k!{/milestone.1000}{^milestone.1000}Other milestone {milestone}{/milestone.1000}";

		expect(renderTemplate(template, milestoneView(1000))).toBe("Reached 1k!");
		expect(renderTemplate(template, milestoneView(500))).toBe("Other milestone 500");
	});

	it("renders the sections of many milestones, and nested inverted ones", () => {
		const template =
			"{#milestone.100}Milestone 100!{/milestone.100}{#milestone.500}Milestone 500!{/milestone.500}{#milestone.1000}Milestone 1000!{/milestone.1000}{^milestone.100}{^milestone.500}{^milestone.1000}Other milestone {milestone}{/milestone.1000}{/milestone.500}{/milestone.100}";

		for (const milestone of [100, 500, 1000]) {
			expect(renderTemplate(template, milestoneView(milestone))).toBe(`Milestone ${milestone}!`);
		}

		expect(renderTemplate(template, milestoneView(250))).toBe("Other milestone 250");
	});
});

// What Mustache 4.2 does with the rest of its syntax, which the bot does not test
describe("renderTemplate, as Mustache", () => {
	const render = (template: string, level = 5) => renderTemplate(template, xpView(level));

	it.each([
		["{unknown} and {user.unknown} and {level.7}", " and  and "],
		["{level.5}", "true"],
		["{ user.id } {\n level\n}", `${USER_ID} 5`],
		["{{xp}} {&xp}", "1,000 1,000"],
		["a {! a comment } b {> partial} c", "a  b  c"],
		["{anything at all}", ""],
		["} is text", "} is text"],
	])("renders %j as %j", (template, expected) => {
		expect(render(template)).toBe(expected);
	});

	it.each([
		["{#level.10}no end", "an unclosed section"],
		["{/level.10}", "an unopened section"],
		["{#level.10}{#xp}{/level.10}{/xp}", "sections closed out of order"],
		["{{xp}", "an unclosed unescaped variable"],
		["{=only=}", "delimiters that are not a pair"],
		["{.}", "the view itself, which has no text"],
		["hello {", "an opening tag at the end"],
	])("leaves %j alone: %s", (template) => {
		expect(render(template)).toBe(template);
	});

	it("drops the line of a tag that stands alone and renders nothing", () => {
		expect(render("Hello\n{#level.10}\nLevel 10!\n{/level.10}\nBye", 10)).toBe("Hello\nLevel 10!\nBye");
		expect(render("Hello\n  {#level.10}  \nLevel 10!\n{/level.10}\nBye", 5)).toBe("Hello\nBye");
		expect(render("a\n{! note }\nb")).toBe("a\nb");
	});

	it("keeps the line of a tag beside text or a variable", () => {
		expect(render("{#level.5}Yes{/level.5}\n{level}\n")).toBe("Yes\n5\n");
		expect(render("{#level.10}Yes{/level.10}\nb")).toBe("\nb");
	});

	it("looks a name up in the value of the section it is in, then outside it", () => {
		expect(render("{#user}{id} {username} {level}{/user}")).toBe(`${USER_ID} TestUser 5`);
		expect(render("{#guild}{.}{/guild} {#xp}{.}{/xp}")).toBe("Test Guild 1,000");
		expect(render("{#level.5}{level}{/level.5}")).toBe("5");
	});

	it("reads an own property of a string with a dotted name alone", () => {
		expect(render("{xp.length} {#xp}{length}{/xp}")).toBe("5 ");
	});

	it("changes the delimiters", () => {
		expect(render("{=<% %>=}<% level %> {level} <%={ }=%>{xp}")).toBe("5 {level} 1,000");
	});
});
