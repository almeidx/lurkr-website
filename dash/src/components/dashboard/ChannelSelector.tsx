import type { PropsWithChildren } from "react";
import Comments from "~icons/gravity-ui/comments";
import Hashtag from "~icons/gravity-ui/hashtag";
import Megaphone from "~icons/gravity-ui/megaphone";
import Volume from "~icons/gravity-ui/volume";
import { MultiSelect } from "@/components/dashboard/MultiSelect.tsx";
import { type Channel, ChannelType } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { groupChannelsByCategory } from "@/utils/group-channels-by-category.ts";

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

export function ChannelSelector({
	"aria-label": ariaLabel,
	channels,
	children,
	defaultValues,
	disabled,
	inputId,
	max,
	onChange,
	settingId,
	required,
}: ChannelSelectorProps) {
	return (
		<MultiSelect
			aria-label={ariaLabel}
			defaultValues={defaultValues}
			disabled={disabled}
			icon={channelIcon}
			inputId={inputId}
			max={max}
			noun="channels"
			onChange={onChange}
			placeholder="e.g. general"
			required={required}
			sections={groupChannelsByCategory(channels)}
			settingId={settingId}
		>
			{children}
		</MultiSelect>
	);
}

interface ChannelSelectorProps extends PropsWithChildren {
	readonly channels: Channel[];
	readonly defaultValues: Channel[];
	readonly disabled?: boolean;
	/** Names the picker, for when the children have no label for it. */
	readonly "aria-label"?: string;
	/** Id of the button that opens the list */
	readonly inputId: string;
	readonly max: number;
	onChange?(newValues: readonly Channel[]): void;
	/** Form field to submit the selected ids in, comma-separated. Without it, they aren't submitted. */
	readonly settingId?: SettingField;
	readonly required?: boolean;
}
