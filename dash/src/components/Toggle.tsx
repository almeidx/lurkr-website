import { Switch } from "@heroui/react";
import { useEffect, useRef } from "react";
import type { SettingField } from "@/lib/setting-field.ts";

export function Toggle(props: ToggleProps) {
	const { "aria-label": ariaLabel, id } = props;

	if ("checked" in props) {
		return <ControlledToggle aria-label={ariaLabel} checked={props.checked} id={id} onChange={props.onChange} />;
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
			<Control />
		</Switch>
	);
}

/**
 * Not submitted: whoever holds `checked` submits it. The form reset that follows a save still sets a switch back to
 * its default, and its input back to its default checked state. Both have to follow `checked`: the first is otherwise
 * the value the switch was mounted with, which `onChange` would be called with, and the second is one React doesn't
 * set again until the next render.
 */
function ControlledToggle({ "aria-label": ariaLabel, checked, id, onChange }: BaseToggleProps & ControlledToggleProps) {
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (inputRef.current) {
			inputRef.current.defaultChecked = checked;
		}
	}, [checked]);

	return (
		<Switch
			aria-label={ariaLabel}
			defaultSelected={checked}
			id={id}
			inputRef={inputRef}
			isSelected={checked}
			onChange={onChange}
		>
			<Control />
		</Switch>
	);
}

function Control() {
	return (
		<Switch.Content>
			<Switch.Control>
				<Switch.Thumb />
			</Switch.Control>
		</Switch.Content>
	);
}

interface BaseToggleProps {
	readonly "aria-label"?: string;
	readonly id?: string;
}

interface ControlledToggleProps {
	readonly checked: boolean;
	onChange(checked: boolean): void;
}

interface UncontrolledToggleProps extends BaseToggleProps {
	/** Also the form field the toggle is submitted in: as `on` when it is on, and not at all when it is off. */
	readonly id?: SettingField;
	readonly initialValue: boolean;
}

type ToggleProps = (BaseToggleProps & ControlledToggleProps) | UncontrolledToggleProps;
