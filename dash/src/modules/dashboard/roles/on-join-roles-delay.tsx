import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { Text } from "@/components/form/text.tsx";
import { MAX_AUTO_ROLE_TIMEOUT } from "@/modules/dashboard/roles/limits.ts";

const MARKS = 6;

/** The scale under the slider: from none to the longest delay, in minutes. */
const STEPS = Array.from({ length: MARKS + 1 }, (_, mark) => `${(MAX_AUTO_ROLE_TIMEOUT / MARKS) * mark}m`);

export function OnJoinRolesDelay({ field }: { readonly field: AnyFieldApi }) {
	return (
		<>
			<Text
				docsPath="/guides/automatically-added-roles-with-timeout#setting-your-timeout"
				htmlFor={field.name}
				tooltip="This can be changed to wait a certain amount of time before giving the role, to make sure the Discord Verification Level settings are not bypassed. Immediately assigning a role will bypass the 10 minute timer for a new member."
			>
				Set the time between joining and getting the role(s)…
			</Text>

			<div className="flex flex-col gap-2">
				<Slider
					{...fieldAria(field)}
					id={field.name}
					max={MAX_AUTO_ROLE_TIMEOUT}
					min={0}
					mobileStepsToHide={[1, 2, 4, 5]}
					onBlur={field.handleBlur}
					onChange={field.handleChange}
					step={1}
					steps={STEPS}
					value={field.state.value}
				/>

				<FieldError field={field} />
			</div>
		</>
	);
}
