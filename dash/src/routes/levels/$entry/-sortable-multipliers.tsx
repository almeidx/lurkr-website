import { type Multiplier, MultiplierDisplay, MultiplierValue } from "./-04-multiplier.tsx";
import { SortableSection } from "./-sortable-section.tsx";

export function SortableMultipliers({ globalMultiplier, multipliers }: SortableMultipliersProps) {
	const headerContent =
		globalMultiplier === 1 ? null : (
			<div className="flex items-center gap-4">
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
