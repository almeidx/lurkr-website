import { progressCircleVariants } from "@heroui/styles";
import type { CSSProperties } from "react";

// HeroUI's `ProgressCircle` drawn by hand, with its classes: a leaderboard renders a hundred of these on the server,
// where the component costs far more than the five elements it comes to.
const slots = progressCircleVariants();
const baseClassName = slots.base({ className: "relative" });
const trackClassName = slots.track({ className: "size-10" });
const trackCircleClassName = slots.trackCircle();
const fillCircleClassName = slots.fillCircle();

const VIEW_BOX_SIZE = 36;
const CENTER = VIEW_BOX_SIZE / 2;
const RADIUS = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STROKE_WIDTH = 1.5;

export function RadialProgressBar({ color, percentage, num }: RadialProgressBarProps) {
	return (
		<div
			aria-label={`Level ${num}`}
			aria-valuemax={100}
			aria-valuemin={0}
			aria-valuenow={percentage}
			aria-valuetext={`${Number(percentage.toFixed(1))}% of the way to level ${num + 1}`}
			className={baseClassName}
			// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<progress>` cannot hold the circle that draws it
			role="progressbar"
			style={{ "--progress-circle-stroke": color ?? "url(#percentual-gradient)" } as CSSProperties}
		>
			<svg className={trackClassName} fill="none" viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}>
				<circle className={trackCircleClassName} cx={CENTER} cy={CENTER} r={RADIUS} strokeWidth={STROKE_WIDTH} />
				<circle
					className={fillCircleClassName}
					cx={CENTER}
					cy={CENTER}
					r={RADIUS}
					strokeDasharray={CIRCUMFERENCE}
					strokeDashoffset={CIRCUMFERENCE * (1 - percentage / 100)}
					strokeLinecap="round"
					strokeWidth={STROKE_WIDTH}
					transform={`rotate(-90 ${CENTER} ${CENTER})`}
				/>
			</svg>
			<span aria-hidden className="absolute text-sm text-foreground tabular-nums">
				{num}
			</span>
		</div>
	);
}

interface RadialProgressBarProps {
	readonly percentage: number;
	readonly color: string | null;
	readonly num: number;
}
