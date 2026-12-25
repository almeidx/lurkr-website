import { Tooltip } from "@heroui/react";
import { useLayoutEffect, useRef, useState } from "react";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import { type BotImportState, importBlock } from "@/modules/dashboard/import/bot-import-state.ts";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";

const BLOCK_REASONS = {
	rateLimited: "Importing is rate limited to once per hour.",
	running: "An import is already in progress.",
	unreadable: "We could not check for an earlier import.",
} as const;

export function BeginImportButton({ state }: { readonly state: BotImportState }) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const block = importBlock(state);
	const isPending = state.status === "starting";
	const isDisabled = block !== null && !isPending;

	// The focus moves between the button and the wrapper that stands in for it, before the browser drops it
	useLayoutEffect(() => {
		const container = containerRef.current;

		if (container?.contains(document.activeElement)) {
			container.querySelector<HTMLElement>(isDisabled ? '[role="button"]' : "button")?.focus({ preventScroll: true });
		}
	}, [isDisabled]);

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
					// The pointer goes through a pending button: a press would take the focus off it
					onMouseDown={(event) => isPending && event.preventDefault()}
					// Focusable in place of the button while that one is disabled, and not a second tab stop otherwise
					render={({ role, tabIndex, ...props }) => <div {...props} {...(isDisabled && { role, tabIndex })} />}
				>
					<ImportConfirmation
						buttonText={
							<>
								Import
								<SystemUpdate />
							</>
						}
						disabled={isDisabled}
						isPending={isPending}
						// The start can be answered before the dialog has faded out. The wrapper has its role, and comes first, only
						// while the button is disabled
						restoreFocus={() => containerRef.current?.querySelector<HTMLElement>('[role="button"], button') ?? null}
						useSubmitButton
					/>
				</Tooltip.Trigger>

				{block && <Tooltip.Content className="max-w-xs md:max-w-prose">{BLOCK_REASONS[block]}</Tooltip.Content>}
			</Tooltip>
		</div>
	);
}
