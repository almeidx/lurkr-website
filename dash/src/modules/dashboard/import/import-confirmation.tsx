import type { ComponentProps } from "react";
import { Confirmation } from "@/components/confirmation.tsx";

/** The button that starts an import of leveling data, once the warning it opens is confirmed. */
export function ImportConfirmation(props: Omit<ComponentProps<typeof Confirmation>, "children" | "variant">) {
	return (
		<Confirmation {...props} variant="primary">
			Are you sure you want to import leveling data into this server?
			<br />
			<span className="font-bold text-danger-soft-foreground">
				This is a destructive and irreversible operation which will overwrite any existing data.
			</span>
		</Confirmation>
	);
}
