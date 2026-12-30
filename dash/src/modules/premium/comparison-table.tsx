import { Chip, Separator, Surface, Tabs } from "@heroui/react";
import clsx from "clsx";
import { useState } from "react";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import type { ConfigLimitComparison, LevelingFeature } from "@/modules/premium/features.ts";
import { type Plan, PLANS } from "@/modules/premium/plans.ts";
import { PremiumTier } from "@/modules/session/api-types.ts";

// The plan of the last column, which the gradient overlays are laid over: its cells are raised above them
const HIGHLIGHTED_TIER = PremiumTier.Guild;
const PLAN_COLUMNS = Object.values(PLANS);

export function ComparisonTable({ section, features }: ComparisonTableProps) {
	const [selectedTier, setSelectedTier] = useState<PremiumTier>(HIGHLIGHTED_TIER);
	const selectedPlan = PLANS[selectedTier];

	return (
		<div className="w-full max-w-7xl">
			<div className="mb-4 flex items-center gap-3">
				<Chip size="sm">{section}</Chip>
				<Separator className="flex-1" />
			</div>

			<div className="mb-4 md:hidden">
				<Tabs onSelectionChange={(key) => setSelectedTier(key as PremiumTier)} selectedKey={selectedTier}>
					<Tabs.ListContainer>
						<Tabs.List className="w-full">
							{PLAN_COLUMNS.map((plan) => (
								<Tabs.Tab className="flex-1" id={plan.tier} key={plan.tier}>
									{plan.gradient ? <span className={plan.gradient.text}>{plan.label}</span> : plan.label}
									<Tabs.Indicator />
								</Tabs.Tab>
							))}
						</Tabs.List>
					</Tabs.ListContainer>
				</Tabs>
			</div>

			<div className="relative">
				{/* Gradient glow behind Ultimate column - hidden on mobile */}
				<div className="pointer-events-none absolute top-0 right-0 -z-10 hidden h-full w-32 rounded-2xl bg-linear-to-br from-[#a2fbec]/30 via-[#f985ff]/30 to-[#4d54fe]/30 opacity-50 blur-xl md:block" />

				{/* Gradient border overlay for Ultimate column - hidden on mobile */}
				<div className="pointer-events-none absolute top-0 right-0 z-10 hidden h-full w-32 rounded-2xl bg-[conic-gradient(from_180deg,#a2fbec,#f985ff,#4d54fe,#f985ff,#a2fbec)] p-px md:block">
					<div className="h-full w-full rounded-[calc(var(--radius-2xl)-1px)] bg-surface" />
				</div>

				<Surface className="overflow-hidden rounded-2xl">
					<table aria-label={`${section} comparison table`} className="w-full border-separate border-spacing-0">
						<thead>
							<tr>
								<th className="w-1/2 border-b border-border bg-default-soft px-4 py-4 text-left text-sm font-medium tracking-wider text-muted uppercase md:w-auto md:px-6">
									Feature
								</th>
								<th className="w-1/2 border-b border-border bg-default-soft px-3 py-4 text-right text-sm font-medium tracking-wider uppercase md:hidden">
									<PlanHeading plan={selectedPlan} />
								</th>
								{PLAN_COLUMNS.map((plan) => (
									<th
										className={clsx(
											"hidden w-32 border-b border-border bg-default-soft p-4 text-center text-sm font-medium tracking-wider uppercase md:table-cell",
											plan.tier === HIGHLIGHTED_TIER && "relative z-20",
										)}
										key={plan.tier}
									>
										<PlanHeading plan={plan} />
									</th>
								))}
							</tr>
						</thead>

						<tbody>
							{features.map((feature, index) => (
								<FeatureRow feature={feature} index={index} key={feature.name} selectedPlan={selectedPlan} />
							))}
						</tbody>
					</table>
				</Surface>
			</div>
		</div>
	);
}

function PlanHeading({ plan }: { readonly plan: Plan }) {
	return <span className={plan.gradient?.text ?? "text-muted"}>{plan.label}</span>;
}

// A component of its own, so that another selected plan leaves the cells of the fixed columns as they are
function FeatureRow({ feature, index, selectedPlan }: FeatureRowProps) {
	return (
		<tr className="transition-colors hover:bg-default-soft">
			<td
				className={clsx(
					"w-1/2 border-b border-separator px-4 py-4 text-sm md:w-auto md:px-6",
					index % 2 !== 0 && "bg-default/20",
				)}
			>
				{feature.name}
			</td>

			<td
				className={clsx(
					"w-1/2 border-b border-separator px-3 py-4 text-right md:hidden",
					index % 2 !== 0 && "bg-default/20",
				)}
			>
				<div className="flex justify-end">
					<PlanCell feature={feature} plan={selectedPlan} />
				</div>
			</td>

			{PLAN_COLUMNS.map((plan) => (
				<td
					className={clsx(
						"hidden border-b border-separator px-4 py-4 text-center md:table-cell",
						plan.tier === HIGHLIGHTED_TIER && "relative z-20",
						index % 2 !== 0 && "bg-default/20",
					)}
					key={plan.tier}
				>
					<PlanCell feature={feature} plan={plan} />
				</td>
			))}
		</tr>
	);
}

function PlanCell({ feature, plan }: PlanCellProps) {
	if (!("suffix" in feature)) {
		return <BooleanIcon value={feature[plan.key]} />;
	}

	// Only the plan for a whole server raises a limit
	return plan.key === "ultimate" ? (
		<span className="text-sm font-medium">
			{feature.ultimate} <span className="text-muted">{feature.suffix}</span>
		</span>
	) : (
		<span className="text-sm text-muted">
			{feature.free} {feature.suffix}
		</span>
	);
}

function BooleanIcon({ value }: { value: boolean }) {
	return (
		<div className="flex justify-center">
			{value ? (
				<div className="flex size-6 items-center justify-center rounded-full bg-success-soft">
					<Check aria-label="Included" className="size-4 text-success-soft-foreground" />
				</div>
			) : (
				<div className="flex size-6 items-center justify-center rounded-full bg-default">
					<Xmark aria-label="Not included" className="size-4 text-muted" />
				</div>
			)}
		</div>
	);
}

interface FeatureRowProps {
	readonly feature: ConfigLimitComparison | LevelingFeature;
	readonly index: number;
	readonly selectedPlan: Plan;
}

interface PlanCellProps {
	readonly feature: ConfigLimitComparison | LevelingFeature;
	readonly plan: Plan;
}

interface ComparisonTableProps {
	section: string;
	features: LevelingFeature[] | ConfigLimitComparison[];
}
