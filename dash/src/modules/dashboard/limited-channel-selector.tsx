import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Channel } from "@/modules/dashboard/api-types.ts";
import { ChannelSelector } from "@/modules/dashboard/channel-selector.tsx";
import { limitFor, limitLabel } from "@/modules/dashboard/limits.ts";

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
