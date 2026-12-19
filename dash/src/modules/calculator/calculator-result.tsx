import { Surface } from "@heroui/react";
import { HelpTooltip } from "@/modules/calculator/calculator-input.tsx";

export function CalculatorResult({ label, tooltip, value, title }: CalculatorResultProps) {
	return (
		<Surface className="rounded-3xl p-6">
			<div className="mb-1 flex items-center gap-2 font-semibold text-muted">
				{label}
				<HelpTooltip about={label}>{tooltip}</HelpTooltip>
			</div>
			<div className="text-3xl font-extrabold tabular-nums" title={title}>
				{value}
			</div>
		</Surface>
	);
}

interface CalculatorResultProps {
	label: string;
	tooltip: string;
	value: string | number;
	title: string;
}
