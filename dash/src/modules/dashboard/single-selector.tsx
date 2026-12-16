import type { AnyFieldApi } from "@tanstack/react-form";
import { FieldError, singlePickProps } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { type Targets, TargetSelector } from "@/modules/dashboard/target-selector.tsx";

/** The channel or role of `field` (`Snowflake | null`), with its label and errors. */
export function SingleSelector({ field, inputId, ...targets }: SingleSelectorProps) {
	return (
		<div className="flex flex-col gap-2">
			<TargetSelector {...targets} {...singlePickProps(field)} inputId={inputId}>
				<Label sub="Max. 1">{"roles" in targets ? "Role" : "Channel"}</Label>
			</TargetSelector>

			<FieldError field={field} />
		</div>
	);
}

type SingleSelectorProps = Targets & {
	readonly field: AnyFieldApi;
	readonly inputId: string;
};
