import { Tooltip } from "@heroui/react";
import { useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { type BotImportState, importBlock } from "@/modules/dashboard/import/bot-import-state.ts";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";

export function BeginImportButton({ state }: { readonly state: BotImportState }) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);
	const block = importBlock(state);

	// Only a blocked button has something to explain. Left open, the tooltip would come back with the next block
	if (!block && isTooltipOpen) {
		setIsTooltipOpen(false);
	}

	// The button keeps its place in the tree whether it is blocked or not: its confirmation dialog would close otherwise
	return (
		<Tooltip delay={50} isDisabled={!block} isOpen={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
			<Tooltip.Trigger
				className="w-fit rounded-3xl"
				onBlur={() => setIsTooltipOpen(false)}
				// The focus events of the dialog reach this too
				onFocus={(event) => setIsTooltipOpen(event.target === event.currentTarget)}
				// Focusable in place of the button while that one is disabled, and not a second tab stop otherwise
				render={({ role, tabIndex, ...props }) => <div {...props} {...(block && { role, tabIndex })} />}
			>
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
			</Tooltip.Trigger>

			{block && (
				<Tooltip.Content className="max-w-xs md:max-w-prose">
					{block === "running" ? "An import is already in progress." : "Importing is rate limited to once per hour."}
				</Tooltip.Content>
			)}
		</Tooltip>
	);
}
