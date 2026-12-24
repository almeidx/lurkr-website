import { Tooltip } from "@heroui/react";
import { useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { type BotImportState, importBlock } from "@/modules/dashboard/import/bot-import-state.ts";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";

export function BeginImportButton({ state }: { readonly state: BotImportState }) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);

	const block = importBlock(state);

	const btn = (
		<ImportConfirmation
			buttonText={
				<>
					Import
					<SystemUpdate />
				</>
			}
			disabled={block !== null}
			useSubmitButton
		/>
	);

	if (block) {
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
					{block === "running" ? "An import is already in progress." : "Importing is rate limited to once per hour."}
				</Tooltip.Content>
			</Tooltip>
		);
	}

	return btn;
}
