import { Surface } from "@heroui/react";
import CircleQuestionFill from "~icons/gravity-ui/circle-question-fill";
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";

export function CalculatorResult({ label, tooltip, value, title }: CalculatorResultProps) {
	return (
		<Surface className="rounded-3xl p-6">
			<div className="mb-2 flex items-center gap-2 tracking-wider text-muted uppercase">
				{label}
				<ResponsiveTooltip
					aria-label={`${label} help`}
					content={<div className="max-w-xs text-center">{tooltip}</div>}
					delay={100}
				>
					<div className="cursor-help transition-colors hover:text-foreground">
						<CircleQuestionFill className="size-3.5 fill-current" />
					</div>
				</ResponsiveTooltip>
			</div>
			<div className="text-2xl font-semibold" title={title}>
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
