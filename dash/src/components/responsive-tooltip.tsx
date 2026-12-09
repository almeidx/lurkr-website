// From https://github.com/heroui-inc/heroui/issues/2036#issuecomment-3199781880

import { Tooltip, type TooltipProps } from "@heroui/react";
import { useRef, useState } from "react";

// There is a problem with the standard tooltip on mobile, it cannot be opened
// https://github.com/heroui-inc/heroui/issues/2036
// https://webawesome.com/docs/components/tooltip
// Web Awesome handles it nicely, it allows multiple triggers, and by default has `hover focus`
// This adds focus handling, so that on focus the tooltip is opened, and on blur it is closed - works well on mobile
// A tap on the trigger also toggles it: the trigger keeps the focus after a tap closed the tooltip, so no focus event
// would open it again

export function ResponsiveTooltip({
	"aria-label": ariaLabel,
	children,
	content,
	isOpen,
	onOpenChange,
	...props
}: ResponsiveTooltipProps) {
	const [localIsOpen, setLocalIsOpen] = useState(false);
	const open = isOpen ?? localIsOpen;
	// A press closes the tooltip before its click arrives, so the click reads what the press started from
	const wasOpenOnPress = useRef(false);

	return (
		<Tooltip
			isOpen={open}
			onOpenChange={(nextOpen) => {
				setLocalIsOpen(nextOpen);
				onOpenChange?.(nextOpen);
			}}
			{...props}
		>
			<Tooltip.Trigger<"button">
				aria-label={ariaLabel}
				className="rounded-lg"
				onBlur={() => setLocalIsOpen(false)}
				onFocus={() => setLocalIsOpen(true)}
				// A real button: inside a <label>, a tap on the default <div> would move focus to the field and close the tooltip
				render={(domProps) => (
					<button
						{...domProps}
						onClick={(event) => {
							domProps.onClick?.(event);
							// `detail` is 0 for a keyboard's click, which had no press: the focus opened the tooltip already
							if (event.detail > 0) {
								setLocalIsOpen(!wasOpenOnPress.current);
							}
						}}
						onPointerDown={(event) => {
							wasOpenOnPress.current = open;
							domProps.onPointerDown?.(event);
						}}
						type="button"
					/>
				)}
			>
				{children}
			</Tooltip.Trigger>
			<Tooltip.Content className="max-w-prose break-normal">{content}</Tooltip.Content>
		</Tooltip>
	);
}

interface ResponsiveTooltipProps extends TooltipProps {
	"aria-label"?: string;
	content: React.ReactNode;
}
