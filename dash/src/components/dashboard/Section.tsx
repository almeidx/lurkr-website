import { Card, Typography } from "@heroui/react";
import type { PropsWithChildren } from "react";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";

export function Section(props: SectionProps) {
	const { children, id, name } = props;

	return (
		<Card className="gap-4 px-6 py-8" id={id}>
			{name && (
				<Typography
					className="flex items-center"
					render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>}
					type="h5"
				>
					{name}
					{"docsPath" in props && <DocsBubble path={props.docsPath} tooltip={props.tooltip} />}
				</Typography>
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
