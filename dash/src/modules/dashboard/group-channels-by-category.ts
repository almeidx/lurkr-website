import { type Channel, ChannelType } from "@/modules/dashboard/api-types.ts";

const NON_CATEGORIZED = "Non categorized";

export interface ChannelGroup {
	readonly items: Channel[];
	readonly name: string;
}

/**
 * Groups the channels under the name of their parent, with the ones that have none first. Categories are only shown
 * as the name of a group, and a parent that isn't in `channels` counts as none.
 */
export function groupChannelsByCategory(channels: readonly Channel[]): ChannelGroup[] {
	const channelsById = new Map<string, Channel>();
	for (const channel of channels) {
		if (!channelsById.has(channel.id)) {
			channelsById.set(channel.id, channel);
		}
	}

	const groups = new Map<Channel | null, Channel[]>();
	for (const channel of channels) {
		if (channel.type === ChannelType.GuildCategory) continue;

		const parent = (channel.parentId ? channelsById.get(channel.parentId) : null) ?? null;
		const items = groups.get(parent);

		if (items) {
			items.push(channel);
		} else {
			groups.set(parent, [channel]);
		}
	}

	return [...groups]
		.map(([parent, items]) => ({ items, name: parent?.name ?? NON_CATEGORIZED }))
		.sort((a, b) => {
			if (a.name === NON_CATEGORIZED) return -1;
			if (b.name === NON_CATEGORIZED) return 1;

			return a.name.localeCompare(b.name);
		});
}
