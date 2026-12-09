import { Switch } from "@heroui/react";

export function Toggle({
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	"aria-label": ariaLabel,
	checked,
	id,
	onBlur,
	onChange,
}: ToggleProps) {
	return (
		<Switch
			aria-describedby={ariaDescribedBy}
			aria-label={ariaLabel}
			id={id}
			isInvalid={ariaInvalid}
			isSelected={checked}
			onBlur={onBlur}
			onChange={onChange}
		>
			<Switch.Content>
				<Switch.Control>
					<Switch.Thumb />
				</Switch.Control>
			</Switch.Content>
		</Switch>
	);
}

interface ToggleProps {
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	readonly "aria-label"?: string;
	readonly checked: boolean;
	readonly id?: string;
	onBlur?(): void;
	onChange(checked: boolean): void;
}
