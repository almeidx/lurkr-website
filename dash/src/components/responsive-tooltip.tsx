import { Popover } from "@heroui/react";
import { type FocusEvent, type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

const CLOSE_DELAY = 150;

/**
 * A tooltip that also works without a pointer to hover with. HeroUI's `Tooltip` opens on hover and focus only, which a
 * touch screen has neither of (https://github.com/heroui-inc/heroui/issues/2036), so this is a `Popover`, which a
 * press opens and closes, taught the rest of a tooltip's manners: a mouse opens it by hovering the trigger and closes
 * it by leaving, the keyboard opens it by focusing the trigger, and Escape, moving on, scrolling or a press anywhere
 * else closes it.
 */
export function ResponsiveTooltip({ "aria-label": ariaLabel, children, content, delay = 0 }: ResponsiveTooltipProps) {
	const id = useId();
	const [open, setOpen] = useState(false);
	const timer = useRef<number>(undefined);

	function setOpenAfter(next: boolean, ms: number) {
		clearTimeout(timer.current);
		timer.current = window.setTimeout(() => setOpen(next), ms);
	}

	function setOpenNow(next: boolean) {
		clearTimeout(timer.current);
		setOpen(next);
	}

	useEffect(() => () => clearTimeout(timer.current), []);

	// The popover is non-modal, so the page stays usable under it: closing it on a press elsewhere is then up to this.
	// So is Escape, wherever the focus is: a hover opens the tooltip without moving the focus to the trigger.
	useEffect(() => {
		if (!open) return;

		function close() {
			clearTimeout(timer.current);
			setOpen(false);
		}

		function closeOnOutsidePress(event: globalThis.PointerEvent) {
			if (!(event.target instanceof Element && event.target.closest(`[data-responsive-tooltip="${id}"]`))) close();
		}

		function closeOnEscape(event: globalThis.KeyboardEvent) {
			if (event.key === "Escape") close();
		}

		document.addEventListener("pointerdown", closeOnOutsidePress, true);
		document.addEventListener("keydown", closeOnEscape, true);
		return () => {
			document.removeEventListener("pointerdown", closeOnOutsidePress, true);
			document.removeEventListener("keydown", closeOnEscape, true);
		};
	}, [id, open]);

	// Only a mouse hovers: a touch fires these around its tap too, and the press is what opens it there
	const hoverProps = {
		onPointerEnter: (event: PointerEvent) => {
			if (event.pointerType === "mouse") setOpenAfter(true, open ? 0 : delay);
		},
		onPointerLeave: (event: PointerEvent) => {
			if (event.pointerType === "mouse") setOpenAfter(false, CLOSE_DELAY);
		},
	};

	return (
		<Popover isOpen={open} onOpenChange={setOpenNow}>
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
							setOpenNow(false);
						}}
						onFocus={(event: FocusEvent<HTMLButtonElement>) => {
							domProps.onFocus?.(event);
							// The keyboard's focus only: a press focuses the trigger as well, and then toggles it
							if (event.target.matches(":focus-visible")) setOpenNow(true);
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
	/** How long a mouse hovers the trigger before the tooltip opens, in milliseconds. */
	readonly delay?: number;
}
