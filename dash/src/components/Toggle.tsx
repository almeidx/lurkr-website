import { Switch } from "@heroui/react";

export function Toggle(props: ToggleProps) {
	const { "aria-label": ariaLabel, id } = props;

	const control = (
		<Switch.Content>
			<Switch.Control>
				<Switch.Thumb />
			</Switch.Control>
		</Switch.Content>
	);

	if ("checked" in props) {
		return (
			<Switch aria-label={ariaLabel} id={id} isSelected={props.checked} name={id} onChange={props.onChange}>
				{control}
			</Switch>
		);
	}

	return (
		// `key` is required here to prevent rollback to previous setting after saving
		<Switch
			aria-label={ariaLabel}
			defaultSelected={props.initialValue}
			id={id}
			key={String(props.initialValue)}
			name={id}
		>
			{control}
		</Switch>
	);
}

type ToggleProps = {
	readonly "aria-label"?: string;
	/** Also the form field the toggle is submitted in: as `on` when it is on, and not at all when it is off. */
	readonly id?: string;
} & ({ readonly checked: boolean; onChange(checked: boolean): void } | { readonly initialValue: boolean });
