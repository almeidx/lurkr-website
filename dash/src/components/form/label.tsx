import { Description, Label as HeroLabel } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function Label({ children, htmlFor, id, sub }: LabelProps) {
	return (
		<span className="flex flex-wrap items-baseline gap-x-2">
			{/* Without a field to point to, it is text, which the picker or list it is in takes as its label */}
			<HeroLabel elementType={htmlFor ? "label" : "span"} htmlFor={htmlFor} id={id}>
				{children}
			</HeroLabel>

			{sub ? <Description>({sub})</Description> : null}
		</span>
	);
}

interface LabelProps extends PropsWithChildren {
	readonly sub?: string;
	readonly htmlFor?: string;
	readonly id?: string;
}
