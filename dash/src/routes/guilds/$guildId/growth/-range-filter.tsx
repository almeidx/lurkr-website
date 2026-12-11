import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { useState } from "react";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { type DateSpan, GROWTH_PRESETS, type GrowthPreset, type GrowthRange, type IsoDate } from "./-growth.ts";

const PRESET_LABELS: Record<GrowthPreset, string> = {
	"1y": "1 year",
	"7d": "7 days",
	"30d": "30 days",
	"90d": "90 days",
	all: "All time",
};

export function RangeFilter({ bounds, onChange, range, span }: RangeFilterProps) {
	return (
		<div className="flex flex-col gap-4">
			<ToggleButtonGroup
				aria-label="Range"
				className="flex-wrap justify-start"
				disallowEmptySelection
				isDetached
				onSelectionChange={(keys) => {
					const [preset] = keys;
					if (preset) onChange({ kind: "preset", preset: preset as GrowthPreset });
				}}
				selectedKeys={range.kind === "preset" ? [range.preset] : []}
				selectionMode="single"
				size="sm"
			>
				{GROWTH_PRESETS.map((preset) => (
					<ToggleButton id={preset} key={preset}>
						{PRESET_LABELS[preset]}
					</ToggleButton>
				))}
			</ToggleButtonGroup>

			<div className="grid gap-3 xs:max-w-md xs:grid-cols-2">
				<DateInput
					id="growth-from"
					label="From"
					max={span.to}
					min={bounds.from}
					onCommit={(from) => onChange({ from, kind: "custom", to: span.to })}
					value={span.from}
				/>
				<DateInput
					id="growth-to"
					label="To"
					max={bounds.to}
					min={span.from}
					onCommit={(to) => onChange({ from: span.from, kind: "custom", to })}
					value={span.to}
				/>
			</div>
		</div>
	);
}

/**
 * A day picker that applies a day once it is complete and between `min` and `max`. While a year is typed, the input
 * holds days such as `0002-12-01`, which stay in the box until the year is done.
 */
function DateInput({ id, label, max, min, onCommit, value }: DateInputProps) {
	const [draft, setDraft] = useState<string>(value);
	const [syncedValue, setSyncedValue] = useState(value);

	if (value !== syncedValue) {
		setSyncedValue(value);
		setDraft(value);
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{label}</Label>
			<Input
				className="min-w-0"
				id={id}
				max={max}
				min={min}
				onChange={(next) => {
					setDraft(next);
					// The input's value is a full `YYYY-MM-DD` or empty, and days in that form sort as text
					if (next && next >= min && next <= max && next !== value) onCommit(next as IsoDate);
				}}
				placeholder="YYYY-MM-DD"
				type="date"
				value={draft}
			/>
		</div>
	);
}

interface RangeFilterProps {
	/** The first and last day with data, which a custom range stays within. */
	readonly bounds: DateSpan;
	onChange(range: GrowthRange): void;
	readonly range: GrowthRange;
	readonly span: DateSpan;
}

interface DateInputProps {
	readonly id: string;
	readonly label: string;
	readonly max: IsoDate;
	readonly min: IsoDate;
	onCommit(date: IsoDate): void;
	readonly value: IsoDate;
}
