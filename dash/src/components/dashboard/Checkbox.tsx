import { Checkbox as HeroCheckbox } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function Checkbox({
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	checked,
	children,
	id,
	onBlur,
	onChange,
}: CheckboxProps) {
	return (
		<HeroCheckbox
			aria-describedby={ariaDescribedBy}
			id={id}
			isInvalid={ariaInvalid}
			isSelected={checked}
			onBlur={onBlur}
			onChange={onChange}
			variant="secondary"
		>
			<HeroCheckbox.Content>
				<HeroCheckbox.Control>
					<HeroCheckbox.Indicator />
				</HeroCheckbox.Control>

				{children}
			</HeroCheckbox.Content>
		</HeroCheckbox>
	);
}

interface CheckboxProps extends PropsWithChildren {
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	readonly checked: boolean;
	readonly id?: string;
	onBlur?(): void;
	onChange(checked: boolean): void;
}
