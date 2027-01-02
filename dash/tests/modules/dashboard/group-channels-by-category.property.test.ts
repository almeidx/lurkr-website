import * as fc from "fast-check";
import { expect, it } from "vitest";
import { groupChannelsByCategory } from "@/modules/dashboard/group-channels-by-category.ts";
import { type Channel, ChannelType } from "@/utils/discord.ts";

const anyChannels: fc.Arbitrary<Channel[]> = fc.uniqueArray(
	fc.record({
		id: fc.nat(30).map(String),
		name: fc.constantFrom("a", "b", "Non categorized"),
		parentId: fc.option(fc.nat(30).map(String)),
		type: fc.constantFrom(...Object.values(ChannelType)),
	}),
	{ selector: ({ id }) => id },
);

it("lists every channel once, under its own category, and each category once", async () => {
	await fc.assert(
		fc.property(anyChannels, (channels) => {
			const groups = groupChannelsByCategory(channels);
			const byId = new Map(channels.map((channel) => [channel.id, channel]));
			const parentOf = ({ parentId }: Channel) => (parentId === null ? undefined : byId.get(parentId));

			const listed = groups.flatMap(({ items }) => items.map(({ id }) => id));
			const expected = channels.filter(({ type }) => type !== ChannelType.GuildCategory).map(({ id }) => id);
			expect(listed.toSorted()).toEqual(expected.toSorted());

			const parents = groups.map(({ items, name }) => {
				const [parent, ...others] = new Set(items.map(parentOf));
				expect(others).toEqual([]);
				expect(name).toBe(parent?.name ?? "Non categorized");
				return parent;
			});
			expect(new Set(parents).size).toBe(groups.length);
		}),
	);
});
