import type { Multiplier } from "@/modules/leaderboard/api-types.ts";
import { MultiplierDisplay, MultiplierValue } from "@/modules/leaderboard/multiplier.tsx";
import { SortableSection } from "@/modules/leaderboard/sortable-section.tsx";

export function SortableMultipliers({ globalMultiplier, multipliers }: SortableMultipliersProps) {
	const headerContent =
		globalMultiplier === 1 ? null : (
			<div className="contents">
				<MultiplierValue multiplier={globalMultiplier} />
				<p className="text-sm">Global</p>
			</div>
		);

	return (
		<SortableSection
			data={multipliers}
			headerContent={headerContent}
			keyExtractor={(multiplier) => multiplier.id}
			renderItem={(multiplier) => <MultiplierDisplay {...multiplier} />}
			sortBy={(multiplier) => multiplier.multiplier}
			title="Multipliers"
		/>
	);
}

interface SortableMultipliersProps {
	globalMultiplier: number;
	multipliers: Multiplier[];
}
