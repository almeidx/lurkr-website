import type { AnyFieldApi } from "@tanstack/react-form";
import { ChannelSelector } from "@/components/dashboard/ChannelSelector.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { limitFor, limitLabel } from "@/lib/guild-config.ts";
import type { Channel } from "@/lib/guild.ts";

/** The channels of `field` (`Snowflake[]`), up to the guild's limit, with their label and errors. */
export function LimitedChannelSelector({
	channels,
	field,
	inputId,
	label,
	limit,
	premium,
}: LimitedChannelSelectorProps) {
	return (
		<div className="flex flex-col gap-2">
			<ChannelSelector
				{...fieldAria(field)}
				channels={channels}
				inputId={inputId}
				max={limitFor(limit, premium)}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				value={field.state.value}
			>
				<Label sub={limitLabel(limit)}>{label}</Label>
			</ChannelSelector>

			<FieldError field={field} />
		</div>
	);
}

interface LimitedChannelSelectorProps {
	readonly channels: Channel[];
	readonly field: AnyFieldApi;
	readonly inputId: string;
	readonly label: string;
	readonly limit: "autoPublishChannels" | "xpChannels";
	readonly premium: boolean;
}
