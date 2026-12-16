import { Chip } from "@heroui/react";
import announcementChannel from "@/assets/channel-icons/announcement.svg";
import forumChannel from "@/assets/channel-icons/forum.svg";
import textChannel from "@/assets/channel-icons/text.svg";
import voiceChannel from "@/assets/channel-icons/voice.svg";
import { type Channel, ChannelType, type Role, XpMultiplierType } from "@/modules/dashboard/api-types.ts";
import { RoleDisplay } from "@/modules/leaderboard/role-reward.tsx";

export function MultiplierDisplay({ multiplier, targets, type }: Multiplier) {
	return (
		<div className="contents">
			<MultiplierValue multiplier={multiplier} />

			<div className="flex flex-wrap gap-2 overflow-x-hidden">
				{/* Global multiplier comes without targets key */}
				{targets ? (
					targets.map((target) =>
						type === XpMultiplierType.Channel ? (
							<ChannelDisplay key={target.id} {...(target as Channel)} />
						) : (
							<RoleDisplay key={target.id} {...(target as Role)} />
						),
					)
				) : (
					<p className="text-sm">Global</p>
				)}
			</div>
		</div>
	);
}

export function MultiplierValue({ multiplier }: { readonly multiplier: number }) {
	return (
		<Chip className="w-full min-w-9 justify-center" color="accent" size="lg" variant="soft">
			{multiplier}
		</Chip>
	);
}

function ChannelDisplay({ name, type }: Channel) {
	let channelIcon: string;

	switch (type) {
		case ChannelType.GuildVoice:
			channelIcon = voiceChannel;
			break;
		case ChannelType.GuildAnnouncement:
			channelIcon = announcementChannel;
			break;
		case ChannelType.GuildForum:
			channelIcon = forumChannel;
			break;
		default:
			channelIcon = textChannel;
			break;
	}

	return (
		<Chip className="max-w-full shrink">
			{/* The icons are white artwork: as a mask they take the colour of the chip's text */}
			<span
				aria-hidden
				className="size-3 shrink-0 bg-current mask-contain mask-center mask-no-repeat"
				style={{ maskImage: `url("${channelIcon}")` }}
			/>
			<Chip.Label className="truncate">{name}</Chip.Label>
		</Chip>
	);
}

export interface Multiplier {
	readonly id: string;
	readonly multiplier: number;
	readonly targets: Channel[] | Role[];
	readonly type: XpMultiplierType;
}
