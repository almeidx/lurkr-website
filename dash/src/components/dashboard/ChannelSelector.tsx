import { type PropsWithChildren, useState } from "react";
import Select, { type StylesConfig } from "react-select";
import { type Channel, ChannelType } from "@/lib/guild.ts";
import { mapChannelIdsToChannels } from "@/utils/map-channel-ids-to-channels.ts";
import { baseSelectStyles, selectMenuStyles, selectMultiValueLabelStyles } from "./select-styles.ts";

const baseChannelSelectStyles: StylesConfig<Channel, true> = {
	...baseSelectStyles,
	menu: (baseStyles) => ({
		...selectMenuStyles(baseStyles),
		zIndex: "999999",
	}),
	multiValueLabel: (baseStyles) => ({
		...selectMultiValueLabelStyles(baseStyles),
		":before": {
			content: "'#'",
			margin: "0 0.2rem",
		},
	}),
};

export function ChannelSelector({
	"aria-label": ariaLabel,
	channels,
	children,
	defaultValues,
	disabled,
	inputId,
	max,
	menuPlacement = "auto",
	onChange,
	settingId,
	required,
}: ChannelSelectorProps) {
	const [values, setValues] = useState(defaultValues as Readonly<typeof defaultValues>);

	const nonCategorizedName = "Non categorized";

	const categorized = channels.reduce((acc, channel) => {
		const parent = mapChannelIdsToChannels(channel.parentId, channels)[0] ?? null;

		if (channel.type !== ChannelType.GuildCategory) {
			if (acc.has(parent)) {
				acc.get(parent)!.push(channel);
			} else {
				acc.set(parent, [channel]);
			}
		}

		return acc;
	}, new Map<Channel | null, Channel[]>());

	const channelOptions = [...categorized.entries()]
		.map(([parent, items]) => ({
			label: parent?.name ?? nonCategorizedName,
			options: items,
		}))
		.sort((a, b) => {
			if (a.label === nonCategorizedName) return -1;
			if (b.label === nonCategorizedName) return 1;

			return a.label.localeCompare(b.label);
		});

	const channelSelectStyles: StylesConfig<Channel, true> = {
		...baseChannelSelectStyles,
		container: (baseStyles) => ({
			...baseStyles,
			opacity: disabled ? "var(--disabled-opacity)" : undefined,
		}),
	};

	return (
		<>
			<input
				className="hidden size-0"
				name={settingId}
				readOnly
				type="hidden"
				value={values.map(({ id }) => id).join(",")}
			/>

			<label className="flex flex-col gap-2" htmlFor={inputId}>
				{children}

				<Select
					closeMenuOnSelect={false}
					getOptionLabel={(option) => option.name}
					getOptionValue={(option) => option.id}
					aria-label={ariaLabel}
					inputId={inputId}
					instanceId={`${inputId}-select`}
					isDisabled={disabled}
					isMulti
					menuPlacement={menuPlacement}
					onChange={(newValues) => {
						if (newValues.length > max) return;

						setValues(newValues);
						onChange?.(newValues);
					}}
					options={channelOptions}
					placeholder="e.g. general"
					required={required}
					styles={channelSelectStyles}
					value={values}
				/>
			</label>
		</>
	);
}

interface ChannelSelectorProps extends PropsWithChildren {
	readonly channels: Channel[];
	readonly defaultValues: Channel[];
	readonly disabled?: boolean;
	/** Names the input, for when the children have no label for it. */
	readonly "aria-label"?: string;
	/** Id for the input where the user can type */
	readonly inputId: string;
	readonly max: number;
	readonly menuPlacement?: "auto" | "top" | "bottom";
	onChange?(newValues: readonly Channel[]): void;
	/** Form field to submit the selected ids in, comma-separated. Without it, they aren't submitted. */
	readonly settingId?: string;
	readonly required?: boolean;
}
