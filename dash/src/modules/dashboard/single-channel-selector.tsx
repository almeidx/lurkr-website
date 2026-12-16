import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Channel } from "@/modules/dashboard/api-types.ts";
import { ChannelSelector } from "@/modules/dashboard/channel-selector.tsx";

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
