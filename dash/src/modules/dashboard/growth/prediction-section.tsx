import { FieldError, InputGroup, Label, TextField } from "@heroui/react";
import { Fragment, useState } from "react";
import Flag from "~icons/gravity-ui/flag";
import { Separator } from "@/components/separator.tsx";
import type { GuildMemberCountsPage } from "@/modules/dashboard/growth/api-types.ts";
import { averageFormat, changeFormat, countFormat, formatDay } from "@/modules/dashboard/growth/format.ts";
import { addDays, type IsoDate } from "@/modules/dashboard/growth/growth.ts";
import {
	type Forecast,
	forecast,
	MAX_YEARS_AHEAD,
	parseTarget,
	predictTarget,
	projectedCount,
	type TargetPrediction,
	upcomingTargets,
} from "@/modules/dashboard/growth/prediction.ts";
import { Stat } from "@/modules/dashboard/growth/stat.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

const UNAVAILABLE_MESSAGES: Record<Extract<Forecast, { kind: "unavailable" }>["reason"], string> = {
	"not-enough-data":
		"Predictions need at least three days of member count changes, and Lurkr has not recorded that many yet. It records the count every day at 00:00 UTC.",
	"not-tracked": "Predictions need member count tracking, since they project from the counts Lurkr records every day.",
};

const PROJECTIONS = [
	{ days: 30, label: "In 30 Days" },
	{ days: 90, label: "In 90 Days" },
	{ days: 365, label: "In 1 Year" },
] as const;

export function PredictionSection({ memberCounts, today }: PredictionSectionProps) {
	const prediction = forecast(memberCounts);

	return (
		<Section name="Prediction">
			{prediction.kind === "pace" ? (
				<PaceForecast averagePerDay={prediction.averagePerDay} memberCount={memberCounts.memberCount} today={today} />
			) : (
				<p className="text-sm text-muted">{UNAVAILABLE_MESSAGES[prediction.reason]}</p>
			)}
		</Section>
	);
}

function PaceForecast({ averagePerDay, memberCount, today }: PaceForecastProps) {
	const targets = upcomingTargets(memberCount);
	const [entry, setEntry] = useState<TargetEntry>({ status: "suggested" });
	const input = entry.status === "typed" ? entry.input : String(targets[0]);
	const target = parseTarget(input);

	return (
		<>
			<p className="text-sm text-muted">
				Over the last two weeks, leaving out unusual days, the member count changed by{" "}
				<span className="font-semibold text-foreground tabular-nums">{averageFormat.format(averagePerDay)}</span> a day
				on average. These predictions assume it keeps that pace.
			</p>

			<Separator />

			<div className="grid gap-6 sm:grid-cols-2 sm:items-start">
				<TextField
					className="sm:max-w-64"
					isInvalid={input !== "" && target === null}
					onChange={(typed) => setEntry({ input: typed, status: "typed" })}
					type="number"
					value={input}
					variant="secondary"
				>
					<Label className="text-muted">Target Member Count</Label>
					<InputGroup>
						<InputGroup.Prefix>
							<Flag />
						</InputGroup.Prefix>
						<InputGroup.Input min={0} placeholder={`e.g. ${targets[0]}`} step={1} />
					</InputGroup>
					<FieldError>Enter a whole number of members</FieldError>
				</TextField>

				{target !== null && (
					<dl>
						<TargetResult
							averagePerDay={averagePerDay}
							memberCount={memberCount}
							prediction={predictTarget(target, memberCount, averagePerDay, today)}
							target={target}
						/>
					</dl>
				)}
			</div>

			{averagePerDay > 0 && (
				<>
					<Separator />

					<div className="flex flex-col gap-3">
						<h4 className="text-sm text-muted">Upcoming Targets</h4>
						<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
							{targets.map((upcoming) => (
								<Fragment key={upcoming}>
									<dt className="text-end font-semibold tabular-nums">{countFormat.format(upcoming)}</dt>
									<dd>
										<UpcomingDate prediction={predictTarget(upcoming, memberCount, averagePerDay, today)} />
									</dd>
								</Fragment>
							))}
						</dl>
					</div>
				</>
			)}

			<Separator />

			<div className="flex flex-col gap-3">
				<h4 className="text-sm text-muted">Expected Members</h4>
				<dl className="grid gap-6 sm:grid-cols-3">
					{PROJECTIONS.map(({ days, label }) => {
						const projected = projectedCount(memberCount, averagePerDay, days);

						return (
							<Stat
								detail={`${changeFormat.format(projected - memberCount)} by ${formatDay(addDays(today, days))}`}
								key={days}
								label={label}
								value={countFormat.format(projected)}
							/>
						);
					})}
				</dl>
			</div>
		</>
	);
}

function TargetResult({ averagePerDay, memberCount, prediction, target }: TargetResultProps) {
	const label = "Predicted Date";

	switch (prediction.kind) {
		case "date":
			return <Stat detail={inDays(prediction.days)} label={label} value={formatDay(prediction.date)} />;
		case "reached":
			return (
				<Stat
					detail={`This server has ${countFormat.format(memberCount)} members`}
					label={label}
					value="Already reached"
				/>
			);
		case "not-growing":
			return (
				<Stat
					detail={`At ${averageFormat.format(averagePerDay)} members a day, it will not reach ${countFormat.format(target)}`}
					label={label}
					value="Not growing"
				/>
			);
		case "too-far":
			return (
				<Stat detail="Too far away at this pace to give a date" label={label} value={`Over ${MAX_YEARS_AHEAD} years`} />
			);
	}
}

function UpcomingDate({ prediction }: { readonly prediction: TargetPrediction }) {
	switch (prediction.kind) {
		case "date":
			return (
				<>
					{formatDay(prediction.date)} <span className="text-muted">· {inDays(prediction.days).toLowerCase()}</span>
				</>
			);
		case "reached":
			return <span className="text-muted">Already reached</span>;
		case "not-growing":
			return <span className="text-muted">Not growing</span>;
		case "too-far":
			return <span className="text-muted">{`Over ${MAX_YEARS_AHEAD} years away`}</span>;
	}
}

function inDays(days: number) {
	if (days === 0) return "Today";
	return `In ${countFormat.format(days)} ${days === 1 ? "day" : "days"}`;
}

/** The target field follows the first upcoming target, which moves with the member count, until one is typed. */
type TargetEntry = { readonly status: "suggested" } | { readonly status: "typed"; readonly input: string };

interface PredictionSectionProps {
	readonly memberCounts: GuildMemberCountsPage;
	readonly today: IsoDate;
}

interface PaceForecastProps {
	readonly averagePerDay: number;
	readonly memberCount: number;
	readonly today: IsoDate;
}

interface TargetResultProps {
	readonly averagePerDay: number;
	readonly memberCount: number;
	readonly prediction: TargetPrediction;
	readonly target: number;
}
