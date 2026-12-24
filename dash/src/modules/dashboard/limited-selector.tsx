import type { AnyFieldApi } from "@tanstack/react-form";
import type { ComponentProps, ReactNode } from "react";
import { DocsBubble, type DocsProps } from "@/components/docs-bubble.tsx";
import { FieldError, selectionProps } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { channelItem } from "@/modules/dashboard/channel-selector.tsx";
import { InactiveListField } from "@/modules/dashboard/inactive-list.tsx";
import { limitFor, limitLabel } from "@/modules/dashboard/limits.ts";
import { roleItem } from "@/modules/dashboard/role-selector.tsx";
import { type Targets, TargetSelector } from "@/modules/dashboard/target-selector.tsx";

/**
 * The channels or roles of `field` (`Snowflake[]`), up to the guild's limit, with their label and errors, and the
 * setting's inactive channels or roles under them.
 */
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
	const inactive =
		"roles" in targets
			? { item: roleItem(targets.roles), noun: "role" }
			: { item: channelItem(targets.channels), noun: "channel" };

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

			<InactiveListField {...inactive} field={field} setting={limit} />
		</div>
	);
}

type LimitedSelectorProps = DocsProps &
	Targets & {
		readonly field: AnyFieldApi;
		readonly inputId: string;
		readonly label: ReactNode;
		/** A tiered list setting: its limit on how many can be picked, and its inactive values. */
		readonly limit: ComponentProps<typeof InactiveListField>["setting"];
		readonly premium: boolean;
		/** What the limit counts, when the label doesn't say: `"roles"`. */
		readonly unit?: string;
	};
