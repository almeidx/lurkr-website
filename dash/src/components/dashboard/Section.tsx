import { Card } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";

export function Section(props: SectionProps) {
	const { children, id, name } = props;

	return (
		<Card className="gap-4 px-6 py-8" id={id}>
			{name && (
				<h3 className={typographyVariants({ type: "h5" }).base({ className: "flex items-center" })}>
					{name}
					{"docsPath" in props && <DocsBubble path={props.docsPath} tooltip={props.tooltip} />}
				</h3>
			)}

			{children}
		</Card>
	);
}

type SectionProps =
	| BaseSectionProps
	| (BaseSectionProps & {
			readonly docsPath: string;
			readonly tooltip: string;
	  });

type BaseSectionProps = PropsWithChildren<{
	readonly name?: string;
	readonly id?: string;
}>;
