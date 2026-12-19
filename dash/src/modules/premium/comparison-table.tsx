import { Chip, Surface, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import clsx from "clsx";
import { useId, useState } from "react";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import type { ConfigLimitComparison, LevelingFeature } from "@/modules/premium/features.ts";
import { type Plan, PLANS } from "@/modules/premium/plans.ts";
import { PremiumTier } from "@/modules/session/api-types.ts";

const PLAN_COLUMNS = Object.values(PLANS);
const HEADING_CLASS_NAME = "bg-surface-secondary px-4 py-3 font-bold md:px-6";

export function ComparisonTable({ section, features }: ComparisonTableProps) {
	const headingId = useId();
	const [selectedTier, setSelectedTier] = useState<PremiumTier>(PremiumTier.Guild);
	const selectedPlan = PLANS[selectedTier];

	return (
		<div className="w-full">
			<h3 className={typographyVariants({ type: "h3" }).base({ className: "mb-4" })} id={headingId}>
				{section}
			</h3>

			<div className="mb-4 md:hidden">
				<ToggleButtonGroup
					aria-label="Plan to compare"
					disallowEmptySelection
					fullWidth
					isDetached
					onSelectionChange={(keys) => {
						const [tier] = keys;
						if (tier) setSelectedTier(tier as PremiumTier);
					}}
					selectedKeys={[selectedTier]}
					selectionMode="single"
				>
					{PLAN_COLUMNS.map((plan) => (
						<ToggleButton id={plan.tier} key={plan.tier}>
							{plan.label}
						</ToggleButton>
					))}
				</ToggleButtonGroup>
			</div>

			<Surface className="overflow-hidden rounded-3xl">
				<table aria-labelledby={headingId} className="w-full border-separate border-spacing-0">
					<thead>
						<tr>
							<th className={clsx(HEADING_CLASS_NAME, "text-left")} scope="col">
								Feature
							</th>
							<PlanHeading className="md:hidden" plan={selectedPlan} />
							{PLAN_COLUMNS.map((plan) => (
								<PlanHeading className="max-md:hidden" key={plan.tier} plan={plan} />
							))}
						</tr>
					</thead>

					<tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr>*]:border-separator">
						{features.map((feature) => (
							<tr className="transition-colors hover:bg-surface-secondary" key={feature.name}>
								<th className="px-4 py-3 text-left font-semibold md:px-6" scope="row">
									{feature.name}
								</th>

								<td className="px-4 py-3 text-center md:hidden">
									<PlanCell feature={feature} plan={selectedPlan} />
								</td>

								{PLAN_COLUMNS.map((plan) => (
									<td className="px-4 py-3 text-center max-md:hidden" key={plan.tier}>
										<PlanCell feature={feature} plan={plan} />
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</Surface>
		</div>
	);
}

function PlanHeading({ className, plan }: { readonly className: string; readonly plan: Plan }) {
	return (
		<th
			className={clsx(
				HEADING_CLASS_NAME,
				"w-44 text-center",
				plan.key === "ultimate" &&
					// Starts under the column before it, so the colour comes in with no edge
					"relative isolate text-navy before:absolute before:inset-y-0 before:right-0 before:-left-18 before:-z-1 before:bg-linear-to-r before:from-transparent before:via-[#a2fbec] before:via-45% before:to-[#f7b6fb]",
				className,
			)}
			scope="col"
		>
			{plan.label}
		</th>
	);
}

function PlanCell({
	feature,
	plan,
}: {
	readonly feature: ConfigLimitComparison | LevelingFeature;
	readonly plan: Plan;
}) {
	if (!("suffix" in feature)) {
		return <BooleanIcon value={feature[plan.key]} />;
	}

	// Only the plan for a whole server raises a limit
	return plan.key === "ultimate" ? (
		<Chip className="bg-[#fbc9ff] font-bold text-navy tabular-nums" size="lg">
			{feature.ultimate} {feature.suffix}
		</Chip>
	) : (
		<span className="text-muted tabular-nums">
			{feature.free} {feature.suffix}
		</span>
	);
}

function BooleanIcon({ value }: { value: boolean }) {
	return value ? (
		<span className="inline-flex size-6 items-center justify-center rounded-full bg-success text-success-foreground">
			<Check aria-label="Included" />
		</span>
	) : (
		<span className="inline-flex size-6 items-center justify-center rounded-full bg-default text-muted">
			<Xmark aria-label="Not included" />
		</span>
	);
}

interface ComparisonTableProps {
	section: string;
	features: LevelingFeature[] | ConfigLimitComparison[];
}
