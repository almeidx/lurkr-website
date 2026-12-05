import { Radio as HeroRadio } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function Radio({ children, controlPosition = "start", value }: RadioProps) {
	return (
		<HeroRadio value={value}>
			<HeroRadio.Content className={controlPosition === "end" ? "w-full flex-row-reverse justify-between" : undefined}>
				<HeroRadio.Control>
					<HeroRadio.Indicator />
				</HeroRadio.Control>

				{children}
			</HeroRadio.Content>
		</HeroRadio>
	);
}

export { RadioGroup } from "@heroui/react";

interface RadioProps extends PropsWithChildren {
	readonly controlPosition?: "end" | "start";
	readonly value: string;
}
