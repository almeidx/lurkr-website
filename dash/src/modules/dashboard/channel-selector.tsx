import Comments from "~icons/gravity-ui/comments";
import Hashtag from "~icons/gravity-ui/hashtag";
import Megaphone from "~icons/gravity-ui/megaphone";
import Volume from "~icons/gravity-ui/volume";
import { MultiSelect, type SelectorProps } from "@/components/form/multi-select.tsx";
import { groupChannelsByCategory } from "@/modules/dashboard/group-channels-by-category.ts";
import type { InactiveItem } from "@/modules/dashboard/inactive-list.tsx";
import { type Channel, ChannelType } from "@/utils/discord.ts";

function channelIcon({ type }: Channel) {
	switch (type) {
		case ChannelType.GuildVoice:
			return <Volume className="shrink-0 text-muted" />;
		case ChannelType.GuildAnnouncement:
			return <Megaphone className="shrink-0 text-muted" />;
		case ChannelType.GuildForum:
			return <Comments className="shrink-0 text-muted" />;
		default:
			return <Hashtag className="shrink-0 text-muted" />;
	}
}

/** Picks up to `max` of `channels`, grouped by category. */
export function ChannelSelector({ channels, ...props }: ChannelSelectorProps) {
	return (
		<MultiSelect
			{...props}
			icon={channelIcon}
			item={channelItem(channels)}
			noun="channels"
			placeholder="e.g. general"
			sections={groupChannelsByCategory(channels)}
		/>
	);
}

/**
 * How a saved channel id is shown: as the channel of `channels`, or under a neutral name when it is not among them, so
 * that it can still be removed. It was most likely deleted, but the bot may also not know the server's channels yet.
 */
export function channelItem(channels: readonly Channel[]) {
	return (id: string): InactiveItem => {
		const channel = channels.find((candidate) => candidate.id === id);

		return channel ? { icon: channelIcon(channel), name: channel.name } : { name: "Unknown channel" };
	};
}

interface ChannelSelectorProps extends SelectorProps {
	readonly channels: Channel[];
}
