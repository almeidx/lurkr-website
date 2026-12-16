import { Tooltip } from "@heroui/react";
import { useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";

export function BeginImportButton({ isRateLimited, importOngoing }: BeginImportButtonProps) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);

	const disabled = isRateLimited || importOngoing;

	const btn = (
		<ImportConfirmation
			buttonText={
				<>
					Import
					<SystemUpdate />
				</>
			}
			disabled={disabled}
			useSubmitButton
		/>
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

				<Tooltip.Content className="max-w-xs md:max-w-prose">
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
