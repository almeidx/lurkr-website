import { describe, expect, it } from "vitest";
import { type Channel, ChannelType } from "../../../src/modules/dashboard/api-types.ts";
import { groupChannelsByCategory } from "../../../src/modules/dashboard/group-channels-by-category.ts";

function channel(id: string, name: string, parentId: string | null = null, type: ChannelType = ChannelType.GuildText) {
	return { id, name, parentId, type } satisfies Channel;
}

const category = (id: string, name: string) => channel(id, name, null, ChannelType.GuildCategory);

function names(channels: Channel[]) {
	return groupChannelsByCategory(channels).map((group) => [group.name, group.items.map((item) => item.name)]);
}

describe("groupChannelsByCategory", () => {
	it("puts the channels without a category first, then the categories by name", () => {
		expect(
			names([
				category("1", "Voice"),
				category("2", "General"),
				channel("10", "lounge", "1", ChannelType.GuildVoice),
				channel("11", "general", "2"),
				channel("12", "welcome"),
				channel("13", "off-topic", "2"),
			]),
		).toEqual([
			["Non categorized", ["welcome"]],
			["General", ["general", "off-topic"]],
			["Voice", ["lounge"]],
		]);
	});

	it("keeps the channels of a group in the order they came in", () => {
		expect(names([category("1", "General"), channel("12", "b", "1"), channel("11", "a", "1")])).toEqual([
			["General", ["b", "a"]],
		]);
	});

	it("never lists a category as a channel, nor one without channels as a group", () => {
		expect(names([category("1", "Empty"), category("2", "General"), channel("10", "general", "2")])).toEqual([
			["General", ["general"]],
		]);
	});

	it("counts a channel whose category is missing as having none", () => {
		expect(names([channel("10", "orphan", "404"), channel("11", "welcome")])).toEqual([
			["Non categorized", ["orphan", "welcome"]],
		]);
	});

	it("keeps two categories with the same name apart", () => {
		expect(
			names([
				category("1", "Archive"),
				category("2", "Archive"),
				channel("10", "old", "1"),
				channel("11", "older", "2"),
			]),
		).toEqual([
			["Archive", ["old"]],
			["Archive", ["older"]],
		]);
	});

	it("returns nothing for no channels", () => {
		expect(groupChannelsByCategory([])).toEqual([]);
	});
});
