import { Chip, Separator, Surface, Tabs } from "@heroui/react";
import clsx from "clsx";
import { useState } from "react";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import type { ConfigLimitComparison, LevelingFeature } from "@/modules/premium/features.ts";
import { PremiumTier } from "@/modules/session/api-types.ts";

function isConfigLimitFeature(feature: ConfigLimitComparison | LevelingFeature): feature is ConfigLimitComparison {
	return "suffix" in feature;
}

export function ComparisonTable({ section, features }: ComparisonTableProps) {
	const [selectedTab, setSelectedTab] = useState<PremiumTier>(PremiumTier.Guild);

	return (
		<div className="w-full max-w-7xl">
			<div className="mb-4 flex items-center gap-3">
				<Chip size="sm">{section}</Chip>
				<Separator className="flex-1" />
			</div>

			<div className="mb-4 md:hidden">
				<Tabs onSelectionChange={(key) => setSelectedTab(key as PremiumTier)} selectedKey={selectedTab}>
					<Tabs.ListContainer>
						<Tabs.List className="w-full">
							<Tabs.Tab className="flex-1" id={PremiumTier.None}>
								Free
								<Tabs.Indicator />
							</Tabs.Tab>
							<Tabs.Tab className="flex-1" id={PremiumTier.Basic}>
								<span className="text-gradient-lurkr-max">Max</span>
								<Tabs.Indicator />
							</Tabs.Tab>
							<Tabs.Tab className="flex-1" id={PremiumTier.Guild}>
								<span className="text-gradient-lurkr-ultimate">Ultimate</span>
								<Tabs.Indicator />
							</Tabs.Tab>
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
									{selectedTab === PremiumTier.None && <span className="text-muted">Free</span>}
									{selectedTab === PremiumTier.Basic && <span className="text-gradient-lurkr-max">Max</span>}
									{selectedTab === PremiumTier.Guild && <span className="text-gradient-lurkr-ultimate">Ultimate</span>}
								</th>
								<th className="hidden w-32 border-b border-border bg-default-soft p-4 text-center text-sm font-medium tracking-wider text-muted uppercase md:table-cell">
									Free
								</th>
								<th className="hidden w-32 border-b border-border bg-default-soft p-4 text-center text-sm font-medium tracking-wider uppercase md:table-cell">
									<span className="text-gradient-lurkr-max">Max</span>
								</th>
								<th className="relative z-20 hidden w-32 border-b border-border bg-default-soft p-4 text-center text-sm font-medium tracking-wider uppercase md:table-cell">
									<span className="text-gradient-lurkr-ultimate">Ultimate</span>
								</th>
							</tr>
						</thead>

						<tbody>
							{features.map((feature, index) => (
								<tr className="transition-colors hover:bg-default-soft" key={feature.name}>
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
										<MobileCell feature={feature} selectedTab={selectedTab} />
									</td>

									<td
										className={clsx(
											"hidden border-b border-separator px-4 py-4 text-center md:table-cell",
											index % 2 !== 0 && "bg-default/20",
										)}
									>
										<FreeCell feature={feature} />
									</td>
									<td
										className={clsx(
											"hidden border-b border-separator px-4 py-4 text-center md:table-cell",
											index % 2 !== 0 && "bg-default/20",
										)}
									>
										<MaxCell feature={feature} />
									</td>
									<td
										className={clsx(
											"relative z-20 hidden border-b border-separator px-4 py-4 text-center md:table-cell",
											index % 2 !== 0 && "bg-default/20",
										)}
									>
										<UltimateCell feature={feature} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</Surface>
			</div>
		</div>
	);
}

function MobileCell({
	feature,
	selectedTab,
}: {
	feature: ConfigLimitComparison | LevelingFeature;
	selectedTab: PremiumTier;
}) {
	const content = (() => {
		if (selectedTab === PremiumTier.None) {
			return <FreeCell feature={feature} />;
		}
		if (selectedTab === PremiumTier.Basic) {
			return <MaxCell feature={feature} />;
		}
		return <UltimateCell feature={feature} />;
	})();

	return <div className="flex justify-end">{content}</div>;
}

function FreeCell({ feature }: { feature: ConfigLimitComparison | LevelingFeature }) {
	if (isConfigLimitFeature(feature)) {
		return (
			<span className="text-sm text-muted">
				{feature.free} {feature.suffix}
			</span>
		);
	}

	return <BooleanIcon value={feature.free} />;
}

function MaxCell({ feature }: { feature: ConfigLimitComparison | LevelingFeature }) {
	if (isConfigLimitFeature(feature)) {
		return (
			<span className="text-sm text-muted">
				{feature.free} {feature.suffix}
			</span>
		);
	}

	return <BooleanIcon value={feature.max} />;
}

function UltimateCell({ feature }: { feature: ConfigLimitComparison | LevelingFeature }) {
	if (isConfigLimitFeature(feature)) {
		return (
			<span className="text-sm font-medium">
				{feature.ultimate} <span className="text-muted">{feature.suffix}</span>
			</span>
		);
	}

	return <BooleanIcon value={feature.ultimate} />;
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

interface ComparisonTableProps {
	section: string;
	features: LevelingFeature[] | ConfigLimitComparison[];
}
