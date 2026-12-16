import { Surface } from "@heroui/react";
import type { ComponentProps, ReactNode } from "react";
import { Toggle } from "@/components/form/toggle.tsx";

/** A switch that stands on its own, such as the one that turns a system on: on a surface, after its `label`. */
export function ToggleSurface({ label, ...toggle }: ToggleSurfaceProps) {
	return (
		<Surface className="flex w-fit items-center gap-4 rounded-2xl px-4 py-2">
			{label}

			<Toggle {...toggle} />
		</Surface>
	);
}

interface ToggleSurfaceProps extends ComponentProps<typeof Toggle> {
	/** A `<label>` for the switch's `id`. */
	readonly label: ReactNode;
}
