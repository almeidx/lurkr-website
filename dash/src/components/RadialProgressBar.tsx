import { ProgressCircle } from "@heroui/react";
import type { CSSProperties } from "react";

export function RadialProgressBar({ color, percentage, num }: RadialProgressBarProps) {
	return (
		<ProgressCircle
			aria-label={`Level ${num}`}
			className="relative"
			style={{ "--progress-circle-stroke": color ?? "url(#percentual-gradient)" } as CSSProperties}
			value={percentage}
			valueLabel={`${Number(percentage.toFixed(1))}% of the way to level ${num + 1}`}
		>
			<ProgressCircle.Track className="size-10">
				<ProgressCircle.TrackCircle strokeWidth={1.5} />
				<ProgressCircle.FillCircle strokeWidth={1.5} />
			</ProgressCircle.Track>
			<span aria-hidden className="absolute text-sm text-foreground tabular-nums">
				{num}
			</span>
		</ProgressCircle>
	);
}

interface RadialProgressBarProps {
	readonly percentage: number;
	readonly color: string | null;
	readonly num: number;
}
