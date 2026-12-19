import { type Input, InputGroup, Label, TextField } from "@heroui/react";
import type { ComponentProps, ReactNode } from "react";
import CircleQuestionFill from "~icons/gravity-ui/circle-question-fill";
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";

export function CalculatorInput({
	label,
	tooltip,
	onValueChange,
	className,
	startContent,
	...props
}: CalculatorInputProps) {
	return (
		<TextField className={className} type="number" variant="secondary">
			<CalculatorLabel label={label} tooltip={tooltip} />

			<InputGroup>
				<InputGroup.Prefix>{startContent}</InputGroup.Prefix>
				<InputGroup.Input onChange={(e) => onValueChange(e.target.value)} {...props} />
			</InputGroup>
		</TextField>
	);
}

/** A calculator label and its help icon. Outside a field it is a `span`, which labels nothing by itself. */
export function CalculatorLabel({ elementType = "label", label, tooltip }: CalculatorLabelProps) {
	return (
		<Label className="flex items-center gap-1.5" elementType={elementType}>
			{label}
			{tooltip && <HelpTooltip about={label}>{tooltip}</HelpTooltip>}
		</Label>
	);
}

/** The help icon after a label, which shows what the label means. */
export function HelpTooltip({ about, children, iconClassName = "size-3.5" }: HelpTooltipProps) {
	return (
		<ResponsiveTooltip aria-label={`${about} help`} content={<div className="max-w-xs text-center">{children}</div>}>
			<div className="touch-target relative cursor-help text-muted transition-colors hover:text-foreground">
				<CircleQuestionFill className={`${iconClassName} fill-current`} />
			</div>
		</ResponsiveTooltip>
	);
}

interface HelpTooltipProps {
	/** What the help is about, for the icon's name. */
	readonly about: string;
	readonly children: string;
	readonly iconClassName?: string;
}

interface CalculatorLabelProps {
	elementType?: "label" | "span";
	label: string;
	tooltip?: string | undefined;
}

interface CalculatorInputProps extends Omit<ComponentProps<typeof Input>, "className" | "onChange"> {
	label: string;
	tooltip?: string;
	onValueChange: (value: string) => void;
	className?: string;
	startContent?: ReactNode;
}
