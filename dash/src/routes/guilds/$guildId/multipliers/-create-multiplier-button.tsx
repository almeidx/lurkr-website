import { Button, Tooltip } from "@heroui/react";
import { type PropsWithChildren, useState } from "react";

export function CreateMultiplierButton({
	children,
	handleCreateMultiplier,
	maxMultipliers,
	multiplierCount,
	newMultiplier,
	newTargets,
	existingMultiplierValues,
}: CreateMultiplierButtonProps) {
	const [isTooltipOpen, setIsTooltipOpen] = useState(false);

	const multiplierIsInUse = existingMultiplierValues.includes(Number.parseFloat(newMultiplier));
	const isButtonDisabled =
		multiplierCount >= maxMultipliers || !newTargets.length || !newMultiplier || multiplierIsInUse;

	const btn = (
		<Button
			aria-label="Add multiplier"
			isDisabled={isButtonDisabled}
			isIconOnly
			onPress={handleCreateMultiplier}
			variant="primary"
		>
			{children}
		</Button>
	);

	if (isButtonDisabled) {
		return (
			<Tooltip isOpen={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
				<Tooltip.Trigger
					aria-label="Add multiplier"
					className="rounded-3xl"
					onBlur={() => setIsTooltipOpen(false)}
					onFocus={() => setIsTooltipOpen(true)}
				>
					{btn}
				</Tooltip.Trigger>

				<Tooltip.Content className="max-w-xs break-normal md:max-w-prose">
					{multiplierCount >= maxMultipliers
						? "You've reached the maximum number of multipliers."
						: multiplierIsInUse
							? "This multiplier value is already in use."
							: "Please select, at least, one target and enter a multiplier value."}
				</Tooltip.Content>
			</Tooltip>
		);
	}

	return btn;
}

interface CreateMultiplierButtonProps extends PropsWithChildren {
	readonly handleCreateMultiplier: () => void;
	readonly multiplierCount: number;
	readonly maxMultipliers: number;
	readonly newTargets: readonly unknown[];
	readonly newMultiplier: string;
	readonly existingMultiplierValues: readonly number[];
}
