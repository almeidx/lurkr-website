import { Separator as HeroSeparator, type SeparatorProps } from "@heroui/react";

export function Separator({ variant }: Pick<SeparatorProps, "variant">) {
	return <HeroSeparator className="my-2" variant={variant} />;
}
