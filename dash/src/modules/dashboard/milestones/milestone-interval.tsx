import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Text } from "@/components/form/text.tsx";
import {
	MAX_MILESTONES_INTERVAL,
	MILESTONES_INTERVAL_MULTIPLE_OF,
	MIN_MILESTONES_INTERVAL,
} from "@/modules/dashboard/milestones/limits.ts";

export function MilestoneInterval({ field }: { readonly field: AnyFieldApi }) {
	return (
		<>
			<Text
				docsPath="/guides/automatically-controlled-member-milestones#setting-the-milestones-interval"
				htmlFor="milestonesInterval"
				tooltip={`Choose how many members need to join before the next milestone is triggered. This needs to be a multiple of ${MILESTONES_INTERVAL_MULTIPLE_OF}.`}
			>
				Set the interval at which milestones will be announced…
			</Text>

			<Input
				{...fieldAria(field)}
				id="milestonesInterval"
				max={MAX_MILESTONES_INTERVAL}
				min={MIN_MILESTONES_INTERVAL}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				placeholder={`Enter a number that is a multiple of ${MILESTONES_INTERVAL_MULTIPLE_OF}…`}
				step={MILESTONES_INTERVAL_MULTIPLE_OF}
				type="number"
				value={field.state.value}
			/>

			<FieldError field={field} />
		</>
	);
}
