import { Tooltip } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { type BotImportState, importBlock } from "@/modules/dashboard/import/bot-import-state.ts";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";

export function BeginImportButton({ state }: { readonly state: BotImportState }) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const block = importBlock(state);
	const isBlocked = block !== null;

	const hasStartFailed = state.status === "startFailed";

	// Once enabled, the button takes over the focus of the wrapper that stood in for it. After a start that failed it also
	// takes a focus that is nowhere, for the retry: the dialog could not give it back to the button, disabled by then
	useEffect(() => {
		const container = containerRef.current;
		const focused = document.activeElement;

		if (!isBlocked && (container?.contains(focused) || (hasStartFailed && focused === document.body))) {
			container?.querySelector("button")?.focus({ preventScroll: true });
		}
	}, [hasStartFailed, isBlocked]);

	// Only a blocked button has something to explain. Left open, the tooltip would come back with the next block
	if (!block && isTooltipOpen) {
		setIsTooltipOpen(false);
	}

	// The button keeps its place in the tree whether it is blocked or not: its confirmation dialog would close otherwise
	return (
		<div className="w-fit" ref={containerRef}>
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
						disabled={isBlocked}
						useSubmitButton
					/>
				</Tooltip.Trigger>

				{block && (
					<Tooltip.Content className="max-w-xs md:max-w-prose">
						{block === "running" ? "An import is already in progress." : "Importing is rate limited to once per hour."}
					</Tooltip.Content>
				)}
			</Tooltip>
		</div>
	);
}
