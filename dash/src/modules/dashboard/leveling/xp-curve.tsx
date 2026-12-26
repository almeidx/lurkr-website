import { Button, Disclosure } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { lazy, Suspense, useState } from "react";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { shownXp } from "@/modules/dashboard/leveling/shown-xp.ts";
import { useXpCurveSelection, XpCurvePicker } from "@/modules/xp/xp-curve-picker.tsx";
import { xpCurveError } from "@/modules/xp/xp-curve.ts";
import { formatNumber } from "@/utils/format-number.ts";

const XpCurveChart = lazy(async () =>
	import("@/modules/dashboard/leveling/xp-curve-chart.tsx").then((mod) => ({ default: mod.XpCurveChart })),
);

const CHART_HEIGHT = 280;
const SUMMARY_LEVELS = [1, 10, 50, 100];

export function XpCurve({ field }: { readonly field: AnyFieldApi }) {
	const coefficients: number[] = field.state.value;
	const selection = useXpCurveSelection(coefficients);
	const [hasOpenedChart, setHasOpenedChart] = useState(false);

	const validationError = xpCurveError(coefficients);

	return (
		<div className="flex flex-col gap-6">
			<XpCurvePicker
				inputProps={{ ...fieldAria(field), onBlur: field.handleBlur }}
				label={<Label>Select a preset or customize the XP curve…</Label>}
				onChange={field.handleChange}
				selection={selection}
				value={coefficients}
			/>

			<FieldError field={field} />

			<Disclosure onExpandedChange={(isExpanded) => isExpanded && setHasOpenedChart(true)}>
				<Disclosure.Heading>
					<Button fullWidth slot="trigger" variant="secondary">
						XP required per level
						<Disclosure.Indicator />
					</Button>
				</Disclosure.Heading>

				<Disclosure.Content>
					<Disclosure.Body className="-mx-2">
						{/* Mounted on first open, so the chart library is only downloaded when someone looks at it */}
						{hasOpenedChart && (
							<Suspense
								fallback={<div className="rounded-2xl bg-surface-secondary" style={{ height: CHART_HEIGHT }} />}
							>
								<XpCurveChart coefficients={coefficients} height={CHART_HEIGHT} isInvalid={validationError !== null} />
							</Suspense>
						)}
					</Disclosure.Body>
				</Disclosure.Content>
			</Disclosure>

			<div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
				{SUMMARY_LEVELS.map((level) => (
					<span key={level}>
						Level {level}: {formatNumber(shownXp(coefficients, level))} XP
					</span>
				))}
			</div>
		</div>
	);
}
