import { Description, Disclosure, Label, Slider, Surface, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useMemo, useReducer, useState } from "react";
import ArrowDown from "~icons/gravity-ui/arrow-down";
import ArrowRight from "~icons/gravity-ui/arrow-right";
import ArrowUp from "~icons/gravity-ui/arrow-up";
import Comment from "~icons/gravity-ui/comment";
import Flag from "~icons/gravity-ui/flag";
import SquareChartColumn from "~icons/gravity-ui/square-chart-column";
import Stopwatch from "~icons/gravity-ui/stopwatch";
import Thunderbolt from "~icons/gravity-ui/thunderbolt";
import { CutHeading } from "@/components/cut-text.tsx";
import {
	calculate,
	type CalculatorState,
	initialCalculatorState,
	type Pace,
	PACE_PRESETS,
	type PaceInfo,
	prettyDays,
} from "@/modules/calculator/calculate.ts";
import { CalculatorInput, CalculatorLabel, HelpTooltip } from "@/modules/calculator/calculator-input.tsx";
import { CalculatorResult } from "@/modules/calculator/calculator-result.tsx";
import {
	MAX_XP_GAIN_INTERVAL,
	MAX_XP_MULTIPLIER_VALUE,
	MAX_XP_PER_MESSAGE,
	MIN_XP_GAIN_INTERVAL,
	MIN_XP_MULTIPLIER_VALUE,
	MIN_XP_PER_MESSAGE,
} from "@/modules/xp/limits.ts";
import { XpCurvePicker } from "@/modules/xp/xp-curve-picker.tsx";
import {
	detectPreset,
	MAX_LEVEL,
	XP_CURVE_PRESET_LABELS,
	XP_CURVE_PRESETS,
	xpCurveError,
} from "@/modules/xp/xp-curve.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { prettySeconds } from "@/utils/pretty-seconds.ts";
import { Time } from "@/utils/time.ts";

const XP_CURVE_ERROR_ID = "xpCurveError";

/* oxlint-disable sort-keys -- in the order the paces are offered */
const PACE_LABELS: Record<Pace, string> = {
	casual: "Casual",
	regular: "Regular",
	active: "Very active",
	custom: "Custom",
};
/* oxlint-enable sort-keys */

const XP_RANGE_TOOLTIP =
	"The range of base XP earned per valid message. Whenever a user sends a message (after the cooldown), they gain a random amount of XP between the Min and Max values inclusive";

/** The slider covers the levels most people ask about; any other is typed in the box. */
const SLIDER_MAX_LEVEL = 100;

/** Past this many days, the day it lands on says nothing. */
const MAX_DATED_DAYS = 100 * 365;

export function Calculator() {
	const [state, dispatch] = useReducer(calculatorReducer, initialCalculatorState);
	const [pace, setPace] = useState<Pace>("regular");
	const [xpCurve, setXpCurve] = useState<readonly number[]>(XP_CURVE_PRESETS.lurkr);

	// The check walks every level of the curve, so it runs when the curve changes, not on every keystroke elsewhere
	const curveError = useMemo(() => xpCurveError(xpCurve), [xpCurve]);
	const { maxLevel, pace: paceInfo, result, settings } = calculate(state, pace, curveError === null ? xpCurve : null);

	const paceDescription = describePace(pace, paceInfo, settings.xpGainInterval);
	const curvePreset = detectPreset(xpCurve);
	const sliderMax = Math.min(SLIDER_MAX_LEVEL, maxLevel ?? MAX_LEVEL);

	function getUpdaterForField(field: keyof CalculatorState) {
		return (value: string) => dispatch({ field, value });
	}

	return (
		<div className="grid w-full items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
			<div className="flex min-w-0 flex-col gap-4">
				<Surface className="flex flex-col gap-6 rounded-3xl p-6 sm:p-8">
					<Slider
						maxValue={sliderMax}
						minValue={1}
						onChange={(value) => dispatch({ field: "desiredLevel", value: String(value) })}
						value={Math.min(Math.max(Number.parseInt(state.desiredLevel, 10) || 1, 1), sliderMax)}
					>
						<Label>Level you want</Label>
						{/* What is typed below can be past the end of the slider */}
						<Slider.Output className="text-lg font-bold tabular-nums">{state.desiredLevel || "–"}</Slider.Output>
						<Slider.Track>
							<Slider.Fill />
							<Slider.Thumb />
						</Slider.Track>
					</Slider>

					<div className="flex flex-col gap-6 sm:flex-row">
						<CalculatorInput
							className="min-w-0 flex-1"
							id="currentLevel"
							label="Current Level"
							max={maxLevel ?? MAX_LEVEL}
							min={0}
							onValueChange={getUpdaterForField("currentLevel")}
							placeholder="e.g. 5"
							startContent={<SquareChartColumn />}
							value={state.currentLevel}
						/>

						<ArrowRight className="mb-2.5 hidden shrink-0 self-end text-muted md:flex" />

						<CalculatorInput
							// oxlint-disable-next-line jsx-a11y/no-autofocus -- intentional initial focus on the calculator primary input
							autoFocus
							className="min-w-0 flex-1"
							id="desiredLevel"
							label="Desired Level"
							max={maxLevel ?? MAX_LEVEL}
							min={1}
							onValueChange={getUpdaterForField("desiredLevel")}
							placeholder="e.g. 100"
							startContent={<Flag />}
							value={state.desiredLevel}
						/>
					</div>
				</Surface>

				<Surface className="flex flex-col gap-3 rounded-3xl p-6 sm:p-8">
					<CalculatorLabel
						elementType="span"
						label="How much do you chat?"
						tooltip="How many of your messages a day earn XP. Only one message per cooldown does, so a burst of messages in the same minute counts as one"
					/>

					<ToggleButtonGroup
						aria-label="How much you chat"
						className="flex-wrap justify-start"
						disallowEmptySelection
						isDetached
						onSelectionChange={(keys) => {
							const [picked] = keys;
							if (picked) setPace(picked as Pace);
						}}
						selectedKeys={[pace]}
						selectionMode="single"
					>
						{Object.entries(PACE_LABELS).map(([value, label]) => (
							<ToggleButton id={value} key={value}>
								{label}
							</ToggleButton>
						))}
					</ToggleButtonGroup>

					{pace === "custom" && (
						<CalculatorInput
							className="mt-3 sm:max-w-64"
							id="customPace"
							label="Messages a day"
							max={Time.Days / MIN_XP_GAIN_INTERVAL}
							min={1}
							onValueChange={getUpdaterForField("customPace")}
							placeholder="e.g. 50"
							startContent={<Comment />}
							value={state.customPace}
						/>
					)}

					{paceDescription && <Description>{paceDescription}</Description>}
				</Surface>

				<Surface className="rounded-3xl">
					<Disclosure>
						<Disclosure.Heading level={2}>
							<Disclosure.Trigger className="flex w-full items-center justify-between gap-4 rounded-3xl p-6 text-left sm:p-8">
								<span className="flex min-w-0 flex-col gap-1">
									<span className="text-lg font-bold">Server settings</span>
									<span className="text-sm text-muted">
										{curvePreset === "custom" ? "Custom" : XP_CURVE_PRESET_LABELS[curvePreset]} curve ·{" "}
										{settings.xpPerMessageMin}–{settings.xpPerMessageMax} XP · {settings.xpGainInterval}s cooldown ·{" "}
										{settings.multiplier}x
									</span>
								</span>

								<Disclosure.Indicator className="shrink-0" />
							</Disclosure.Trigger>
						</Disclosure.Heading>

						<Disclosure.Content>
							<div className="flex flex-col gap-8 px-6 pb-6 sm:px-8 sm:pb-8">
								<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
									<CalculatorInput
										id="xpGainInterval"
										label="Cooldown (sec)"
										max={MAX_XP_GAIN_INTERVAL / 1000}
										min={MIN_XP_GAIN_INTERVAL / 1000}
										onValueChange={getUpdaterForField("xpGainInterval")}
										placeholder="e.g. 60"
										startContent={<Stopwatch />}
										tooltip="The cooldown in seconds between messages that count for leveling. After sending a message, a user must wait this duration before another message will grant XP. This prevents spamming"
										value={state.xpGainInterval}
									/>

									<CalculatorInput
										id="multiplier"
										label="Multiplier (x)"
										max={MAX_XP_MULTIPLIER_VALUE}
										min={MIN_XP_MULTIPLIER_VALUE}
										onValueChange={getUpdaterForField("multiplier")}
										placeholder="e.g. 1"
										startContent={<Thunderbolt />}
										step={MIN_XP_MULTIPLIER_VALUE}
										tooltip="A global multiplier applied to the base XP generated per message. For example, if a message generates 20 XP and the multiplier is 2.0, the user will actually receive 40 XP"
										value={state.multiplier}
									/>

									<CalculatorInput
										id="xpPerMessageMin"
										label="Min XP per msg."
										max={MAX_XP_PER_MESSAGE}
										min={MIN_XP_PER_MESSAGE}
										onValueChange={getUpdaterForField("xpPerMessageMin")}
										placeholder="e.g. 15"
										startContent={<ArrowDown />}
										tooltip={XP_RANGE_TOOLTIP}
										value={state.xpPerMessageMin}
									/>

									<CalculatorInput
										id="xpPerMessageMax"
										label="Max XP per msg."
										max={MAX_XP_PER_MESSAGE}
										min={MIN_XP_PER_MESSAGE}
										onValueChange={getUpdaterForField("xpPerMessageMax")}
										placeholder="e.g. 40"
										startContent={<ArrowUp />}
										tooltip={XP_RANGE_TOOLTIP}
										value={state.xpPerMessageMax}
									/>
								</div>

								<XpCurvePicker
									inputProps={
										curveError === null ? undefined : { "aria-describedby": XP_CURVE_ERROR_ID, "aria-invalid": true }
									}
									label={
										<CalculatorLabel
											elementType="span"
											label="XP Curve"
											tooltip="The formula for the total XP a level requires, where n is the level. Servers use the Lurkr curve unless an admin picked another preset or set custom coefficients in the dashboard"
										/>
									}
									onChange={setXpCurve}
									value={xpCurve}
								/>

								{curveError !== null && (
									<p className="text-sm text-danger-soft-foreground" id={XP_CURVE_ERROR_ID}>
										{curveError}
									</p>
								)}
							</div>
						</Disclosure.Content>
					</Disclosure>
				</Surface>
			</div>

			<section aria-labelledby="calculator-result" className="flex flex-col gap-6 lg:sticky lg:top-28">
				<div className="flex flex-col gap-3">
					<h2
						className={typographyVariants({ type: "h3" }).base({ className: "flex items-center gap-2" })}
						id="calculator-result"
					>
						{result ? `You'd reach level ${result.desiredLevel} in` : "Time to reach your level"}
						<HelpTooltip about="Time" iconClassName="size-4">
							How long it would take at the pace you picked. It counts only messages that earn XP, so a message sent
							during the cooldown of the one before it doesn't bring the day any closer
						</HelpTooltip>
					</h2>

					<div title={result ? `${result.days.toLocaleString("en")} days` : undefined}>
						<CutHeading as="p" size={1}>
							{result ? prettyDays(result.days) : "Pick a level"}
						</CutHeading>
					</div>

					<p className="text-xl font-medium">
						{result
							? describeArrival(result.days)
							: state.desiredLevel === ""
								? "Enter the level you want to reach"
								: "These numbers don't add up to a result"}
					</p>
				</div>

				<div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
					<CalculatorResult
						label="Messages"
						title={(result?.approxMessages ?? 0).toString()}
						tooltip="The amount of messages you need to write into a valid leveling enabled channel, assuming each one is counted as exp. gain, and assuming your exp. gain is a perfect average between the min and max XP per message values"
						value={formatNumber(result?.approxMessages ?? 0)}
					/>

					<CalculatorResult
						label="XP needed"
						title={(result?.expRequired ?? 0).toString()}
						tooltip="The total amount of exp. needed to get from the current level to the desired one, which is set by the XP curve"
						value={formatNumber(result?.expRequired ?? 0)}
					/>
				</div>

				{result && <p>Fastest possible: {prettySeconds(result.fastestTime)} of nonstop chatting</p>}
			</section>
		</div>
	);
}

function calculatorReducer(state: CalculatorState, action: CalculatorAction): CalculatorState {
	return { ...state, [action.field]: action.value };
}

interface CalculatorAction {
	readonly field: keyof CalculatorState;
	readonly value: string;
}

function describePace(pace: Pace, paceInfo: PaceInfo | null, xpGainInterval: number) {
	if (!paceInfo) {
		return "Enter how many of your messages a day earn XP";
	}

	if (paceInfo.isCapped) {
		return `With a ${xpGainInterval}s cooldown, at most ${paceInfo.max.toLocaleString("en")} messages a day can earn XP`;
	}

	return pace === "custom" ? null : `About ${PACE_PRESETS[pace]} messages a day that earn XP`;
}

/** The day `days` from now, which is only worked out once there is a result, so never on the server. */
function describeArrival(days: number) {
	if (days > MAX_DATED_DAYS) {
		return "a very long time from now";
	}

	const date = new Date(Date.now() + days * Time.Days);

	return `around ${date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`;
}
