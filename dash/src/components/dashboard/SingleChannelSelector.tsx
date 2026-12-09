import type { AnyFieldApi } from "@tanstack/react-form";
import { ChannelSelector } from "@/components/dashboard/ChannelSelector.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import type { Channel } from "@/lib/guild.ts";

/** The channel of `field` (`Snowflake | null`), with its label and errors. */
export function SingleChannelSelector({ channels, field, inputId }: SingleChannelSelectorProps) {
	return (
		<div className="flex flex-col gap-2">
			<ChannelSelector
				{...fieldAria(field)}
				channels={channels}
				inputId={inputId}
				max={1}
				onBlur={field.handleBlur}
				onChange={(ids) => field.handleChange(ids[0] ?? null)}
				value={field.state.value === null ? [] : [field.state.value]}
			>
				<Label sub="Max. 1">Channel</Label>
			</ChannelSelector>

			<FieldError field={field} />
		</div>
	);
}

interface SingleChannelSelectorProps {
	readonly channels: Channel[];
	readonly field: AnyFieldApi;
	readonly inputId: string;
}
