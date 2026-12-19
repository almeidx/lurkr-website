import { typographyVariants } from "@heroui/styles";
import { type PropsWithChildren, useId } from "react";
import { DocsBubble, type DocsPath } from "@/components/docs-bubble.tsx";

/**
 * A card of a dashboard page, in a tint of its own that comes from its place among the sections beside it. A
 * `Separator` between two of its options parts them.
 */
export function Section(props: SectionProps) {
	const { children, id, name } = props;
	const headingId = useId();

	return (
		<section aria-labelledby={name ? headingId : undefined} className="section" id={id}>
			{name && (
				<div className="section__top">
					<h2 className={typographyVariants({ type: "h3" }).base()} id={headingId}>
						{name}
					</h2>
					{props.docsPath !== undefined && <DocsBubble path={props.docsPath} tooltip={props.tooltip} />}
				</div>
			)}

			<div className="section__body">{children}</div>
		</section>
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
