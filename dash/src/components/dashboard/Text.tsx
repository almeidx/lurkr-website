import { Label } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";

export function Text(props: TextProps) {
	const { children, htmlFor } = props;

	const text = htmlFor ? (
		<Label htmlFor={htmlFor} id={`${htmlFor}-label`}>
			{children}
		</Label>
	) : (
		<span className={typographyVariants({ color: "muted", type: "body-sm" }).base()}>{children}</span>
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
