import { Card } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";
import { DocsBubble, type DocsPath } from "@/components/docs-bubble.tsx";

export const SECTION_CLASS_NAME = "gap-4 px-6 py-8";

export function Section(props: SectionProps) {
	const { children, id, name } = props;

	return (
		<Card className={SECTION_CLASS_NAME} id={id}>
			{name && (
				<h3 className={typographyVariants({ type: "h5" }).base({ className: "flex items-center" })}>
					{name}
					{props.docsPath !== undefined && <DocsBubble path={props.docsPath} tooltip={props.tooltip} />}
				</h3>
			)}

			{children}
		</Card>
	);
}

type SectionProps = PropsWithChildren<{ readonly id?: string }> & (UntitledSection | DocumentedSection);

interface UntitledSection {
	readonly docsPath?: never;
	readonly name?: string;
	readonly tooltip?: never;
}

/** The link to the docs, with its tooltip, sits beside the section's name: one comes with the other two. */
interface DocumentedSection {
	readonly docsPath: DocsPath;
	readonly name: string;
	readonly tooltip: string;
}
