import type { ReactNode } from "react";
import { Confirmation, type ConfirmationAction, type ConfirmationProps } from "@/components/confirmation.tsx";

/** The button that starts an import of leveling data, once the warning it opens is confirmed. */
export function ImportConfirmation(props: ImportConfirmationProps) {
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

type ImportConfirmationProps = ConfirmationAction & {
	readonly buttonText: ReactNode;
	readonly disabled?: boolean;
	readonly isPending?: boolean;
	readonly restoreFocus?: ConfirmationProps["restoreFocus"];
};
