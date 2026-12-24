import { Popover } from "@heroui/react";
import { type FocusEvent, type PointerEvent, type ReactNode, useEffect, useId, useReducer } from "react";
import { initialTooltipState, tooltipReducer } from "@/components/tooltip-state.ts";

// A mouse on its way across the trigger does not open it
const OPEN_DELAY = 100;
const CLOSE_DELAY = 150;

/**
 * A tooltip that also works without a pointer to hover with. HeroUI's `Tooltip` opens on hover and focus only, which a
 * touch screen has neither of (https://github.com/heroui-inc/heroui/issues/2036), so this is a `Popover`, which a
 * press opens and closes, taught the rest of a tooltip's manners: a mouse opens it by hovering the trigger and closes
 * it by leaving, the keyboard opens it by focusing the trigger, and Escape, moving on, scrolling or a press anywhere
 * else closes it.
 */
export function ResponsiveTooltip({ "aria-label": ariaLabel, children, content }: ResponsiveTooltipProps) {
	const id = useId();
	const [{ status }, dispatch] = useReducer(tooltipReducer, initialTooltipState);
	const open = status === "open" || status === "closing";

	useEffect(() => {
		if (status !== "opening" && status !== "closing") return;

		const delay = status === "opening" ? OPEN_DELAY : CLOSE_DELAY;
		const timer = setTimeout(() => dispatch({ type: "delayPassed" }), delay);
		return () => clearTimeout(timer);
	}, [status]);

	// The popover is non-modal, so the page stays usable under it: closing it on a press elsewhere is then up to this.
	// So is Escape, wherever the focus is: a hover opens the tooltip without moving the focus to the trigger.
	// Either also calls off a tooltip that is about to open.
	useEffect(() => {
		if (status === "closed") return;

		function closeOnPress(event: globalThis.PointerEvent) {
			const inside = event.target instanceof Element && event.target.closest(`[data-responsive-tooltip="${id}"]`);
			// A press on the trigger toggles the tooltip when it ends: one about to open must not open under it first
			if (!inside || status === "opening") dispatch({ type: "dismissed" });
		}

		function closeOnEscape(event: globalThis.KeyboardEvent) {
			if (event.key === "Escape") dispatch({ type: "dismissed" });
		}

		document.addEventListener("pointerdown", closeOnPress, true);
		document.addEventListener("keydown", closeOnEscape, true);
		return () => {
			document.removeEventListener("pointerdown", closeOnPress, true);
			document.removeEventListener("keydown", closeOnEscape, true);
		};
	}, [id, status]);

	// Only a mouse hovers: a touch fires these around its tap too, and the press is what opens it there
	const hoverProps = {
		onPointerEnter: (event: PointerEvent) => {
			if (event.pointerType === "mouse") dispatch({ type: "entered" });
		},
		onPointerLeave: (event: PointerEvent) => {
			if (event.pointerType === "mouse") dispatch({ type: "left" });
		},
	};

	return (
		<Popover isOpen={open} onOpenChange={(next) => dispatch({ type: next ? "shown" : "dismissed" })}>
			<Popover.Trigger<"button">
				aria-label={ariaLabel}
				className="rounded-lg"
				// A real button: inside a <label>, a press on the default <div> would act on the label's field instead
				render={(domProps) => (
					<button
						{...domProps}
						{...hoverProps}
						aria-describedby={open ? id : undefined}
						// What opens is a tooltip, not the dialog a popover usually holds
						aria-haspopup={undefined}
						data-responsive-tooltip={id}
						onBlur={(event: FocusEvent<HTMLButtonElement>) => {
							domProps.onBlur?.(event);
							dispatch({ type: "dismissed" });
						}}
						onFocus={(event: FocusEvent<HTMLButtonElement>) => {
							domProps.onFocus?.(event);
							// The keyboard's focus only: a press focuses the trigger as well, and then toggles it
							if (event.target.matches(":focus-visible")) dispatch({ type: "shown" });
						}}
						type="button"
					/>
				)}
			>
				{children}
			</Popover.Trigger>

			{/* No `Popover.Dialog`: it would take the focus from the trigger whenever the tooltip opens */}
			<Popover.Content
				{...hoverProps}
				className="max-w-prose rounded-xl p-2 text-xs"
				data-responsive-tooltip={id}
				isNonModal
				placement="top"
			>
				<div id={id} role="tooltip">
					{content}
				</div>
			</Popover.Content>
		</Popover>
	);
}

interface ResponsiveTooltipProps {
	readonly "aria-label"?: string;
	readonly children: ReactNode;
	readonly content: ReactNode;
}
