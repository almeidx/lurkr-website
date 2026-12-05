// From https://github.com/heroui-inc/heroui/issues/2036#issuecomment-3199781880

import { Tooltip, type TooltipProps } from "@heroui/react";
import { useState } from "react";

// There is a problem with the standard tooltip on mobile, it cannot be opened
// https://github.com/heroui-inc/heroui/issues/2036
// https://webawesome.com/docs/components/tooltip
// Web Awesome handles it nicely, it allows multiple triggers, and by default has `hover focus`
// This adds focus handling, so that on focus the tooltip is opened, and on blur it is closed - works well on mobile

export function ResponsiveTooltip({
	"aria-label": ariaLabel,
	children,
	content,
	isOpen,
	onOpenChange,
	...props
}: ResponsiveTooltipProps) {
	const [localIsOpen, setLocalIsOpen] = useState(false);

	return (
		<Tooltip
			isOpen={isOpen ?? localIsOpen}
			onOpenChange={(open) => {
				setLocalIsOpen(open);
				onOpenChange?.(open);
			}}
			{...props}
		>
			<Tooltip.Trigger<"button">
				aria-label={ariaLabel}
				className="rounded-lg"
				onBlur={() => setLocalIsOpen(false)}
				onFocus={() => setLocalIsOpen(true)}
				// A real button: inside a <label>, a tap on the default <div> would move focus to the field and close the tooltip
				render={(domProps) => <button {...domProps} type="button" />}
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
