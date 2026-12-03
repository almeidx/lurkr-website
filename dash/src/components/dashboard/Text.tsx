import { Label, Typography } from "@heroui/react";
import type { PropsWithChildren } from "react";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";

export function Text(props: TextProps) {
	const { children, htmlFor } = props;

	const text = htmlFor ? (
		<Label htmlFor={htmlFor} id={`${htmlFor}-label`}>
			{children}
		</Label>
	) : (
		<Typography
			color="muted"
			render={({ children, ...domProps }) => <span {...domProps}>{children}</span>}
			type="body-sm"
		>
			{children}
		</Typography>
	);

	if (!("docsPath" in props)) {
		return text;
	}

	return (
		<span className="flex items-center">
			{text}
			<DocsBubble path={props.docsPath} tooltip={props.tooltip} />
		</span>
	);
}

type TextProps =
	| BaseTextProps
	| (BaseTextProps & {
			readonly docsPath: string;
			readonly tooltip: string;
	  });

type BaseTextProps = PropsWithChildren<{
	/** Makes this component a label instead of a span. */
	readonly htmlFor?: string;
}>;
