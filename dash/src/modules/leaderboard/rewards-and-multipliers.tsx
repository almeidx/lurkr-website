import { Button, Chip } from "@heroui/react";
import { type ReactNode, useState } from "react";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import ChevronUp from "~icons/gravity-ui/chevron-up";
import announcementChannel from "@/assets/channel-icons/announcement.svg";
import forumChannel from "@/assets/channel-icons/forum.svg";
import textChannel from "@/assets/channel-icons/text.svg";
import voiceChannel from "@/assets/channel-icons/voice.svg";
import type { Multiplier, RoleReward } from "@/modules/leaderboard/api-types.ts";
import { SidebarSection } from "@/modules/leaderboard/sidebar-section.tsx";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { type Channel, ChannelType, type Role } from "@/utils/discord.ts";

export function SortableRoleRewards({ roleRewards }: { readonly roleRewards: RoleReward[] }) {
	return (
		<SortableSection
			data={roleRewards}
			renderTargets={({ roles }) => roles.map((role) => <RoleDisplay key={role.id} {...role} />)}
			title="Role Rewards"
			value={(roleReward) => roleReward.level}
		/>
	);
}

export function SortableMultipliers({ globalMultiplier, multipliers }: SortableMultipliersProps) {
	return (
		<SortableSection
			data={multipliers}
			firstRow={
				globalMultiplier === 1 ? null : (
					<ValueRow value={globalMultiplier}>
						<p className="text-sm">Global</p>
					</ValueRow>
				)
			}
			// Global multiplier comes without targets key
			renderTargets={({ targets, type }) =>
				targets ? (
					type === "Channel" ? (
						targets.map((channel) => <ChannelDisplay key={channel.id} {...channel} />)
					) : (
						targets.map((role) => <RoleDisplay key={role.id} {...role} />)
					)
				) : (
					<p className="text-sm">Global</p>
				)
			}
			title="Multipliers"
			value={(multiplier) => multiplier.multiplier}
		/>
	);
}

/** A card of values, each followed by what it is for, that can be sorted by the value either way. */
function SortableSection<Item extends { readonly id: string }>({
	data,
	firstRow,
	renderTargets,
	title,
	value,
}: SortableSectionProps<Item>) {
	const [sortAscending, setSortAscending] = useState(true);

	if (data.length === 0 && !firstRow) {
		return null;
	}

	const sortedData = data.toSorted((a, b) => (sortAscending ? value(a) - value(b) : value(b) - value(a)));

	function toggleSort() {
		setSortAscending((previousValue) => !previousValue);
	}

	const sortButton =
		data.length > 0 ? (
			<Button
				aria-label={sortAscending ? `Asc, sort ${title} descending` : `Desc, sort ${title} ascending`}
				// A ghost button has no box at rest: pulled out by its padding, its label ends on the card's text line
				className="-mr-3"
				onPress={toggleSort}
				size="sm"
				variant="ghost"
			>
				{sortAscending ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
				{sortAscending ? "Asc" : "Desc"}
			</Button>
		) : null;

	return (
		<SidebarSection title={title} titleAction={sortButton}>
			{/* One grid for every row, so the values share a column and the chips after them start on one line */}
			<div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
				{firstRow}
				{sortedData.map((item) => (
					<ValueRow key={item.id} value={value(item)}>
						<div className="flex flex-wrap gap-2 overflow-x-hidden">{renderTargets(item)}</div>
					</ValueRow>
				))}
			</div>
		</SidebarSection>
	);
}

function ValueRow({ children, value }: { readonly children: ReactNode; readonly value: number }) {
	return (
		<div className="contents">
			<Chip className="w-full min-w-9 justify-center bg-accent font-bold text-accent-foreground tabular-nums" size="lg">
				{value}
			</Chip>

			{children}
		</div>
	);
}

function RoleDisplay({ name, color }: Role) {
	const hex = decimalRoleColorToHex(color);

	return (
		<Chip className="max-w-full shrink">
			<span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
			<Chip.Label className="tag__name truncate">{name}</Chip.Label>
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
			<Chip.Label className="tag__name truncate">{name}</Chip.Label>
		</Chip>
	);
}

interface SortableMultipliersProps {
	readonly globalMultiplier: number;
	readonly multipliers: Multiplier[];
}

interface SortableSectionProps<Item> {
	readonly data: Item[];
	/** A row above the sorted ones, which a section without `data` is still shown for. */
	readonly firstRow?: ReactNode;
	/** The chips after an item's value. */
	renderTargets(item: Item): ReactNode;
	readonly title: string;
	/** The value an item's row starts with, which the rows are sorted by. */
	value(item: Item): number;
}
