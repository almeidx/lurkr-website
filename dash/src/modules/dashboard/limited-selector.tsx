import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { DocsBubble, type DocsProps } from "@/components/docs-bubble.tsx";
import { FieldError, selectionProps } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { limitFor, limitLabel, type PremiumLimit } from "@/modules/dashboard/limits.ts";
import { type Targets, TargetSelector } from "@/modules/dashboard/target-selector.tsx";

/** The channels or roles of `field` (`Snowflake[]`), up to the guild's limit, with their label and errors. */
export function LimitedSelector({
	docsPath,
	field,
	inputId,
	label,
	limit,
	premium,
	tooltip,
	unit,
	...targets
}: LimitedSelectorProps) {
	const labelElement = <Label sub={limitLabel(limit, unit)}>{label}</Label>;

	return (
		<div className="flex flex-col gap-2">
			<TargetSelector {...targets} {...selectionProps(field)} inputId={inputId} max={limitFor(limit, premium)}>
				{docsPath === undefined ? (
					labelElement
				) : (
					<div className="flex items-center">
						{labelElement}

						<DocsBubble path={docsPath} tooltip={tooltip} />
					</div>
				)}
			</TargetSelector>

			<FieldError field={field} />
		</div>
	);
}

type LimitedSelectorProps = DocsProps &
	Targets & {
		readonly field: AnyFieldApi;
		readonly inputId: string;
		readonly label: ReactNode;
		/** A limit on how many can be picked. */
		readonly limit: Exclude<PremiumLimit, "mentionCooldown">;
		readonly premium: boolean;
		/** What the limit counts, when the label doesn't say: `"roles"`. */
		readonly unit?: string;
	};
