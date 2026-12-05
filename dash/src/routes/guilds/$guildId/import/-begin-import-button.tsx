import { Tooltip } from "@heroui/react";
import { useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { Confirmation } from "@/components/Confirmation.tsx";

export function ImportConfirmationMessage() {
	return (
		<>
			Are you sure you want to import leveling data into this server?
			<br />
			<span className="font-bold text-danger-soft-foreground">
				This is a destructive and irreversible operation which will overwrite any existing data.
			</span>
		</>
	);
}

export function BeginImportButton({ isRateLimited, importOngoing }: BeginImportButtonProps) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);

	const disabled = isRateLimited || importOngoing;

	const btn = (
		<Confirmation
			buttonText={
				<>
					Import
					<SystemUpdate />
				</>
			}
			disabled={disabled}
			useSubmitButton
			variant="primary"
		>
			<ImportConfirmationMessage />
		</Confirmation>
	);

	if (disabled) {
		return (
			<Tooltip delay={50} isOpen={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
				<Tooltip.Trigger
					className="w-fit rounded-3xl"
					onBlur={() => setIsTooltipOpen(false)}
					onFocus={() => setIsTooltipOpen(true)}
				>
					{btn}
				</Tooltip.Trigger>

				<Tooltip.Content className="max-w-xs break-normal md:max-w-prose">
					{importOngoing ? "An import is already in progress." : "Importing is rate limited to once per hour."}
				</Tooltip.Content>
			</Tooltip>
		);
	}

	return btn;
}

interface BeginImportButtonProps {
	isRateLimited: boolean;
	importOngoing: boolean;
}
