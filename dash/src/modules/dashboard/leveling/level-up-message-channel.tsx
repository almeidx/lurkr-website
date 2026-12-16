import { RadioGroup } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import DoNotDisturbAlt from "~icons/material-symbols/block-outline";
import Chat from "~icons/material-symbols/chat";
import ChatBubble from "~icons/material-symbols/chat-bubble";
import Topic from "~icons/material-symbols/topic";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Radio } from "@/components/form/radio.tsx";
import { XpAnnouncementChannelType } from "@/modules/dashboard/api-types.ts";
import { ChannelSelector } from "@/modules/dashboard/channel-selector.tsx";
import type { Channel } from "@/utils/discord.ts";

export function LevelUpMessageChannel({ channelField, channels, typeField }: LevelUpMessageChannelProps) {
	const isCustom = typeField.state.value === XpAnnouncementChannelType.Custom;
	const { "aria-describedby": typeDescribedBy, "aria-invalid": typeInvalid } = fieldAria(typeField);

	return (
		<div className="flex w-fit flex-col gap-2">
			<RadioGroup
				aria-describedby={typeDescribedBy}
				aria-label="Level up message channel"
				isInvalid={typeInvalid}
				onBlur={typeField.handleBlur}
				onChange={typeField.handleChange}
				value={typeField.state.value}
				variant="secondary"
			>
				<Radio controlPosition="end" value={XpAnnouncementChannelType.Direct}>
					<span className="flex items-center">
						<Chat className="mr-2 fill-icon-gradient-tertiary" />
						Direct messages
					</span>
				</Radio>

				<Radio controlPosition="end" value={XpAnnouncementChannelType.SameChannel}>
					<span className="flex items-center">
						<Topic className="mr-2 fill-icon-gradient-tertiary" />
						The same channel
					</span>
				</Radio>

				<Radio controlPosition="end" value={XpAnnouncementChannelType.None}>
					<span className="flex items-center">
						<DoNotDisturbAlt className="mr-2 fill-icon-gradient-tertiary" />
						None
					</span>
				</Radio>

				<Radio controlPosition="end" value={XpAnnouncementChannelType.Custom}>
					<span className="flex items-center">
						<ChatBubble className="mr-2 fill-icon-gradient-tertiary" />
						Custom Channel
					</span>
				</Radio>
			</RadioGroup>

			<FieldError field={typeField} />

			{/* Kept out of the radio group, which would otherwise handle the arrow keys pressed in the selector. The channel
			    stays in the form while another type is picked, and is only saved with Custom. */}
			<ChannelSelector
				{...fieldAria(channelField)}
				aria-label="Custom channel"
				channels={channels}
				disabled={!isCustom}
				inputId="custom-leveling-channel"
				max={1}
				onBlur={channelField.handleBlur}
				onChange={(ids) => channelField.handleChange(ids[0] ?? null)}
				value={isCustom && channelField.state.value !== null ? [channelField.state.value] : []}
			/>

			<FieldError field={channelField} />
		</div>
	);
}

interface LevelUpMessageChannelProps {
	readonly channelField: AnyFieldApi;
	readonly channels: Channel[];
	readonly typeField: AnyFieldApi;
}
