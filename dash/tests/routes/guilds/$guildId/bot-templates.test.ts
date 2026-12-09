import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Embed } from "@/lib/guild.ts";
import { levelUpMessagePlaceholders } from "@/routes/guilds/$guildId/leveling/-level-up-message-placeholders.ts";
import { levelUpView } from "@/routes/guilds/$guildId/leveling/-level-up-message-view.ts";
import { milestoneMessagePlaceholders } from "@/routes/guilds/$guildId/milestones/-milestone-message-placeholders.ts";
import { milestoneView } from "@/routes/guilds/$guildId/milestones/-milestone-message-view.ts";
import { type RenderedEmbed, renderEmbed } from "@/utils/embed-preview.ts";
import { renderTemplate } from "@/utils/message-template.ts";

// What the bot rendered, with real discord.js users and guilds: the note in the fixtures says how they were made
const { cases, milestoneMessages, milestoneVariables, xpEmbeds, xpMessages, xpVariables } = JSON.parse(
	readFileSync(new URL("../../../fixtures/bot-templates.json", import.meta.url), "utf8"),
) as Fixtures;

const names = (placeholders: readonly { name: string }[]) =>
	placeholders.map(({ name }) => name.slice(1, -1)).toSorted();

// The embed the bot sends, in the shape the preview renders: what the bot left out is empty
function sentEmbed(embed: SentEmbed | null): RenderedEmbed | null {
	if (!embed) return null;

	const { author, color, description, fields, footer, image, thumbnail, title, url } = embed;

	return {
		authorIcon: author?.icon_url ?? "",
		authorName: author?.name ?? "",
		authorUrl: author?.url ?? "",
		color,
		description: description ?? "",
		fields: (fields ?? []).map((field) => ({ inline: field.inline ?? false, name: field.name, value: field.value })),
		footerIcon: footer?.icon_url ?? "",
		footerText: footer?.text ?? "",
		image: image?.url ?? "",
		thumbnail: thumbnail?.url ?? "",
		title: title ?? "",
		url: url ?? "",
	};
}

describe("the placeholders", () => {
	it("are the variables of the bot", () => {
		expect(names(levelUpMessagePlaceholders)).toEqual(xpVariables.toSorted());
		expect(names(milestoneMessagePlaceholders)).toEqual(milestoneVariables.toSorted());
	});
});

describe.each(cases.filter((entry) => entry.kind === "xp"))("$name", ({ context, expected }) => {
	const view = levelUpView(context as Parameters<typeof levelUpView>[0]);

	it.each(Object.entries(expected.messages))("renders the message %j as the bot", (key, message) => {
		expect(renderTemplate(xpMessages[key] ?? "", view)).toBe(message);
	});

	it.each(Object.entries(expected.embeds ?? {}))("renders the embed %j as the bot", (key, embed) => {
		expect(renderEmbed(xpEmbeds[key] ?? {}, view)).toEqual(sentEmbed(embed));
	});
});

describe.each(cases.filter((entry) => entry.kind === "milestone"))("$name", ({ context, expected }) => {
	const view = milestoneView(context as Parameters<typeof milestoneView>[0]);

	it.each(Object.entries(expected.messages))("renders the message %j as the bot", (key, message) => {
		expect(renderTemplate(milestoneMessages[key] ?? "", view)).toBe(message);
	});
});

// The bot leaves out a link it drops, where the dashboard's embed has none without its image
type SentEmbed = Omit<Embed, "image" | "thumbnail"> & { image?: { url?: string }; thumbnail?: { url?: string } };

interface Fixtures {
	cases: {
		context: object;
		expected: { embeds?: Record<string, SentEmbed | null>; messages: Record<string, string> };
		kind: "milestone" | "xp";
		name: string;
	}[];
	milestoneMessages: Record<string, string>;
	milestoneVariables: string[];
	xpEmbeds: Record<string, Embed>;
	xpMessages: Record<string, string>;
	xpVariables: string[];
}
