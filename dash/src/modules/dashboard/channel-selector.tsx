import Comments from "~icons/gravity-ui/comments";
import Hashtag from "~icons/gravity-ui/hashtag";
import Megaphone from "~icons/gravity-ui/megaphone";
import Volume from "~icons/gravity-ui/volume";
import { MultiSelect, type SelectorProps } from "@/components/form/multi-select.tsx";
import { type Channel, ChannelType } from "@/modules/dashboard/api-types.ts";
import { groupChannelsByCategory } from "@/modules/dashboard/group-channels-by-category.ts";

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
			noun="channels"
			placeholder="e.g. general"
			sections={groupChannelsByCategory(channels)}
		/>
	);
}

interface ChannelSelectorProps extends SelectorProps {
	readonly channels: Channel[];
}
