import {
	DateField,
	type DateRange,
	DateRangePicker,
	I18nProvider,
	Label,
	RangeCalendar,
	ToggleButton,
	ToggleButtonGroup,
} from "@heroui/react";
import { parseDate } from "@internationalized/date";
import { useState } from "react";
import { LOCALE } from "@/modules/dashboard/growth/format.ts";
import {
	type DateSpan,
	GROWTH_PRESETS,
	type GrowthPreset,
	type GrowthRange,
} from "@/modules/dashboard/growth/growth.ts";
import { initialRangePickerState, rangePickerReducer } from "@/modules/dashboard/growth/range-picker-state.ts";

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

			<CustomRangePicker bounds={bounds} onChange={onChange} range={range} span={span} />
		</div>
	);
}

/**
 * Shows the applied days and applies a range once both of its days are complete and within `bounds`. While a year is
 * typed, the field holds days such as `0002-12-01`, which stay in it until the year is done.
 */
function CustomRangePicker({ bounds, onChange, range, span }: RangeFilterProps) {
	const minValue = parseDate(bounds.from);
	const maxValue = parseDate(bounds.to);
	const applied = { bounds, range, span };
	const [stored, setStored] = useState(() => initialRangePickerState(applied));

	const state = rangePickerReducer(stored, { applied, type: "applied" });
	if (state !== stored) setStored(state);

	function changeDraft(draft: DateRange | null) {
		const next = rangePickerReducer(state, { draft, type: "edited" });
		setStored(next);
		if (next.status === "applying") onChange(next.range);
	}

	// React Aria renders `en-US` on the server and the browser's language after hydration: one locale keeps the field
	return (
		<I18nProvider locale={LOCALE}>
			<DateRangePicker
				className="w-full max-w-80"
				key={state.fieldsKey}
				maxValue={maxValue}
				minValue={minValue}
				onChange={changeDraft}
				value={state.value}
			>
				<Label>Custom range</Label>
				<DateField.Group fullWidth variant="secondary">
					<DateField.Input slot="start">{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
					<DateRangePicker.RangeSeparator />
					<DateField.Input slot="end">{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
					<DateField.Suffix>
						<DateRangePicker.Trigger>
							<DateRangePicker.TriggerIndicator />
						</DateRangePicker.Trigger>
					</DateField.Suffix>
				</DateField.Group>
				<DateRangePicker.Popover>
					{/* HeroUI's calendar sets bounds of its own, which win over the ones the picker passes it */}
					<RangeCalendar aria-label="Custom range" maxValue={maxValue} minValue={minValue}>
						<RangeCalendar.Header>
							<RangeCalendar.YearPickerTrigger>
								<RangeCalendar.YearPickerTriggerHeading />
								<RangeCalendar.YearPickerTriggerIndicator />
							</RangeCalendar.YearPickerTrigger>
							<RangeCalendar.NavButton slot="previous" />
							<RangeCalendar.NavButton slot="next" />
						</RangeCalendar.Header>
						<RangeCalendar.Grid>
							<RangeCalendar.GridHeader>
								{(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
							</RangeCalendar.GridHeader>
							<RangeCalendar.GridBody>{(date) => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
						</RangeCalendar.Grid>
						<RangeCalendar.YearPickerGrid>
							<RangeCalendar.YearPickerGridBody>
								{({ year }) => <RangeCalendar.YearPickerCell year={year} />}
							</RangeCalendar.YearPickerGridBody>
						</RangeCalendar.YearPickerGrid>
					</RangeCalendar>
				</DateRangePicker.Popover>
			</DateRangePicker>
		</I18nProvider>
	);
}

interface RangeFilterProps {
	/** The first recorded day and today, which a custom range stays within. */
	readonly bounds: DateSpan;
	onChange(range: GrowthRange): void;
	readonly range: GrowthRange;
	readonly span: DateSpan;
}
