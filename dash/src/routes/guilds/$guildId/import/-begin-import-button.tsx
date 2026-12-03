import { Tooltip, TooltipAnchor, TooltipProvider } from "@ariakit/react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { Confirmation } from "@/components/Confirmation.tsx";

export const IMPORT_BUTTON_CLASS_NAME =
	"text-shadow-regular flex w-fit items-center justify-between gap-3 rounded-lg bg-green px-2 py-1 text-lg font-semibold transition-colors hover:bg-green/90 disabled:bg-green/50 md:text-xl";

export function ImportConfirmationMessage() {
	return (
		<>
			Are you sure you want to import leveling data into this server?
			<br />
			<span className="font-bold text-red">
				This is a destructive and irreversible operation which will overwrite any existing data.
			</span>
		</>
	);
}

export function BeginImportButton({ isRateLimited, importOngoing }: BeginImportButtonProps) {
	const disabled = isRateLimited || importOngoing;

	const btn = (
		<Confirmation
			buttonText={
				<>
					Import
					<SystemUpdate className="size-5 drop-shadow-regular" />
				</>
			}
			className={IMPORT_BUTTON_CLASS_NAME}
			disabled={disabled}
			useSubmitButton
		>
			<ImportConfirmationMessage />
		</Confirmation>
	);

	if (disabled) {
		return (
			<TooltipProvider showTimeout={50}>
				<TooltipAnchor className="w-fit">{btn}</TooltipAnchor>

				<Tooltip className="max-w-xs rounded-lg border bg-darker p-2 leading-relaxed tracking-tight md:max-w-prose">
					{importOngoing ? "An import is already in progress." : "Importing is rate limited to once per hour."}
				</Tooltip>
			</TooltipProvider>
		);
	}

	return btn;
}

interface BeginImportButtonProps {
	isRateLimited: boolean;
	importOngoing: boolean;
}
