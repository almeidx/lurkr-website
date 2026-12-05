import { Surface } from "@heroui/react";
import { useReducer } from "react";
import ArrowDown from "~icons/gravity-ui/arrow-down";
import ArrowRight from "~icons/gravity-ui/arrow-right";
import ArrowUp from "~icons/gravity-ui/arrow-up";
import CircleQuestionFill from "~icons/gravity-ui/circle-question-fill";
import Flag from "~icons/gravity-ui/flag";
import SquareChartColumn from "~icons/gravity-ui/square-chart-column";
import Stopwatch from "~icons/gravity-ui/stopwatch";
import Thunderbolt from "~icons/gravity-ui/thunderbolt";
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";
import {
	MAX_XP_GAIN_INTERVAL,
	MAX_XP_MULTIPLIER_VALUE,
	MAX_XP_PER_MESSAGE,
	MIN_XP_GAIN_INTERVAL,
	MIN_XP_MULTIPLIER_VALUE,
	MIN_XP_PER_MESSAGE,
	XP_CURVE_PRESETS,
} from "@/lib/guild-config.ts";
import { xpForLevel } from "@/lib/xp-curve.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { prettySeconds } from "@/utils/pretty-seconds.ts";
import { CalculatorInput } from "./-calculator-input.tsx";
import { CalculatorResult } from "./-calculator-result.tsx";
import {
	APPROXIMATE_MESSAGES_TOOLTIP,
	ESTIMATED_TIME_TOOLTIP,
	EXPERIENCE_REQUIRED_TOOLTIP,
	LEVELING_MULTIPLIER_TOOLTIP,
	XP_GAIN_INTERVAL_TOOLTIP,
	XP_RANGE_TOOLTIP,
} from "./-tooltips.ts";

const MAX_LEVEL = 6_554;

const initialCalculatorState = {
	currentLevel: "0",
	desiredLevel: "",
	multiplier: "1",
	xpGainInterval: "60",
	xpPerMessageMax: "40",
	xpPerMessageMin: "15",
};

export function Calculator() {
	const [state, dispatch] = useReducer(calculatorReducer, initialCalculatorState);
	const { currentLevel, desiredLevel, multiplier, xpGainInterval, xpPerMessageMax, xpPerMessageMin } = state;

	const { approxMessages, estimatedTime, expRequired } = calculate(
		desiredLevel,
		currentLevel,
		multiplier,
		xpGainInterval,
		xpPerMessageMin,
		xpPerMessageMax,
	);

	const formattedEstimatedTime = prettySeconds(estimatedTime);

	function getUpdaterForField(field: keyof CalculatorState) {
		return (value: string) => dispatch({ field, value });
	}

	return (
		<div className="flex w-full flex-col gap-8">
			<div className="flex w-full flex-col gap-4 lg:flex-row lg:items-start">
				<div className="flex min-w-0 flex-1 flex-col gap-4">
					<Surface className="rounded-3xl p-6 sm:p-8">
						<div className="flex flex-col gap-6 sm:flex-row">
							<CalculatorInput
								className="min-w-0 flex-1"
								id="currentLevel"
								label="Current Level"
								max={MAX_LEVEL}
								min={0}
								onValueChange={getUpdaterForField("currentLevel")}
								placeholder="e.g. 5"
								startContent={<SquareChartColumn />}
								value={currentLevel}
							/>

							<ArrowRight className="mb-2.5 hidden shrink-0 self-end text-muted md:flex" />

							<CalculatorInput
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- intentional initial focus on the calculator primary input
								autoFocus
								className="min-w-0 flex-1"
								id="desiredLevel"
								label="Desired Level"
								max={MAX_LEVEL}
								min={1}
								onValueChange={getUpdaterForField("desiredLevel")}
								placeholder="e.g. 100"
								startContent={<Flag />}
								value={desiredLevel}
							/>
						</div>
					</Surface>

					<Surface className="grid grid-cols-1 gap-6 rounded-3xl p-6 sm:grid-cols-2 sm:p-8">
						<CalculatorInput
							id="xpGainInterval"
							label="Cooldown (sec)"
							max={MAX_XP_GAIN_INTERVAL / 1000}
							min={MIN_XP_GAIN_INTERVAL / 1000}
							onValueChange={getUpdaterForField("xpGainInterval")}
							placeholder="e.g. 60"
							startContent={<Stopwatch />}
							tooltip={XP_GAIN_INTERVAL_TOOLTIP}
							value={xpGainInterval}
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
							tooltip={LEVELING_MULTIPLIER_TOOLTIP}
							value={multiplier}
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
							value={xpPerMessageMin}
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
							value={xpPerMessageMax}
						/>
					</Surface>
				</div>

				<div className="flex w-full shrink-0 flex-col gap-4 lg:sticky lg:top-8 lg:w-96">
					<Surface className="rounded-3xl bg-linear-to-br from-accent-soft to-transparent p-6 backdrop-blur-md">
						<div className="mb-2 flex items-center gap-2 tracking-wider text-muted uppercase">
							Approximate Messages
							<ResponsiveTooltip
								aria-label="Approximate Messages help"
								content={<div className="max-w-xs text-center">{APPROXIMATE_MESSAGES_TOOLTIP}</div>}
								delay={100}
							>
								<div className="cursor-help transition-colors hover:text-foreground">
									<CircleQuestionFill className="size-4 fill-current" />
								</div>
							</ResponsiveTooltip>
						</div>
						<div
							className="bg-linear-to-br from-foreground to-foreground/60 bg-clip-text text-6xl font-bold tracking-tighter text-transparent"
							title={approxMessages.toString()}
						>
							{formatNumber(approxMessages)}
						</div>
					</Surface>

					<div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
						<CalculatorResult
							label="Time"
							title={formattedEstimatedTime}
							tooltip={ESTIMATED_TIME_TOOLTIP}
							value={formattedEstimatedTime}
						/>

						<CalculatorResult
							label="XP Needed"
							title={expRequired.toString()}
							tooltip={EXPERIENCE_REQUIRED_TOOLTIP}
							value={formatNumber(expRequired)}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

function calculatorReducer(state: CalculatorState, action: CalculatorAction): CalculatorState {
	return { ...state, [action.field]: action.value };
}

type CalculatorState = typeof initialCalculatorState;

interface CalculatorAction {
	readonly field: keyof CalculatorState;
	readonly value: string;
}

function calculate(
	desiredLevel: string,
	currentLevel: string,
	multiplier: string,
	xpGainInterval: string,
	xpPerMessageMin: string,
	xpPerMessageMax: string,
) {
	const desiredLevel_ = Number.parseInt(desiredLevel, 10);
	const currentLevel_ = Number.parseInt(currentLevel, 10) || 0;
	const multiplier_ = Number.parseFloat(multiplier) || 1;
	const xpGainInterval_ = Number.parseInt(xpGainInterval, 10) || 60;
	const xpPerMessageMin_ = Number.parseInt(xpPerMessageMin, 10) || 15;
	const xpPerMessageMax_ = Number.parseInt(xpPerMessageMax, 10) || 40;

	function isBetween(value: number, min: number, max: number) {
		return value >= min && value <= max;
	}

	if (
		Number.isNaN(desiredLevel_) ||
		!isBetween(desiredLevel_, 1, MAX_LEVEL) ||
		!isBetween(currentLevel_, 0, MAX_LEVEL) ||
		desiredLevel_ <= currentLevel_ ||
		!isBetween(multiplier_, MIN_XP_MULTIPLIER_VALUE, MAX_XP_MULTIPLIER_VALUE) ||
		!isBetween(xpGainInterval_, MIN_XP_GAIN_INTERVAL / 1000, MAX_XP_GAIN_INTERVAL / 1000) ||
		!isBetween(xpPerMessageMin_, MIN_XP_PER_MESSAGE, MAX_XP_PER_MESSAGE) ||
		!isBetween(xpPerMessageMax_, MIN_XP_PER_MESSAGE, MAX_XP_PER_MESSAGE) ||
		xpPerMessageMin_ > xpPerMessageMax_
	) {
		return { approxMessages: 0, estimatedTime: 0, expRequired: 0 };
	}

	const expRequired =
		xpForLevel(XP_CURVE_PRESETS.lurkr, desiredLevel_) - xpForLevel(XP_CURVE_PRESETS.lurkr, currentLevel_);
	const avgXpPerMessage = (xpPerMessageMin_ + xpPerMessageMax_) / 2;

	const approxMessages = Math.ceil(expRequired / avgXpPerMessage / multiplier_);
	const estimatedTime = approxMessages * xpGainInterval_;

	return { approxMessages, estimatedTime, expRequired };
}
