import { Button } from "@heroui/react";
import type { PropsWithChildren } from "react";
import TrashBin from "~icons/gravity-ui/trash-bin";

/** Shows what an entry of a list is for, e.g. its level, until it is hovered or focused: then it shows that it removes it. */
export function RemoveButton({ "aria-label": ariaLabel, children, onPress }: RemoveButtonProps) {
	return (
		<Button
			aria-label={ariaLabel}
			className="group min-w-10 shrink-0 px-2 md:min-w-9"
			onPress={onPress}
			variant="tertiary"
		>
			<span className="flex items-center group-hover:invisible group-focus-visible:invisible">{children}</span>
			<TrashBin className="absolute hidden text-danger-soft-foreground group-hover:block group-focus-visible:block" />
		</Button>
	);
}

interface RemoveButtonProps extends PropsWithChildren {
	readonly "aria-label": string;
	onPress(): void;
}
