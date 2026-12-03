import { Description, Label as HeroLabel } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function Label({ children, htmlFor, sub }: LabelProps) {
	return (
		<span className="flex flex-wrap items-baseline gap-x-2">
			{/* Without a field to point to, it is text: the selectors already wrap it in the label of their input */}
			<HeroLabel elementType={htmlFor ? "label" : "span"} htmlFor={htmlFor}>
				{children}
			</HeroLabel>

			{sub ? <Description>({sub})</Description> : null}
		</span>
	);
}

interface LabelProps extends PropsWithChildren {
	readonly sub?: string;
	readonly htmlFor?: string;
	/** Has no effect: the labels of HeroUI come in one size. */
	readonly small?: boolean;
}
