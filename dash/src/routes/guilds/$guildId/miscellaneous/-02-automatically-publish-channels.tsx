import type { AnyFieldApi } from "@tanstack/react-form";
import { LimitedChannelSelector } from "@/components/dashboard/LimitedChannelSelector.tsx";
import { type Channel, ChannelType } from "@/lib/guild.ts";

export function AutomaticallyPublishChannels({ channels, field, premium }: AutomaticallyPublishChannelsProps) {
	const announcementChannels = channels.filter(
		(channel) => channel.type === ChannelType.GuildAnnouncement || channel.type === ChannelType.GuildCategory,
	);

	return (
		<LimitedChannelSelector
			channels={announcementChannels}
			field={field}
			inputId="automatically-publish-announcement-channels"
			label="Channel"
			limit="autoPublishChannels"
			premium={premium}
		/>
	);
}

interface AutomaticallyPublishChannelsProps {
	readonly channels: Channel[];
	readonly field: AnyFieldApi;
	readonly premium: boolean;
}
