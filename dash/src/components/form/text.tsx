import { Label } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";
import { DocsBubble, type DocsProps } from "@/components/docs-bubble.tsx";
import { labelId } from "@/components/form/label.tsx";

export function Text({ children, docsPath, htmlFor, tooltip }: TextProps) {
	const text = htmlFor ? (
		<Label htmlFor={htmlFor} id={labelId(htmlFor)}>
			{children}
		</Label>
	) : (
		<span className={typographyVariants({ color: "muted", type: "body-sm" }).base()}>{children}</span>
	);

	if (docsPath === undefined) {
		return text;
	}

	return (
		<span className="flex items-center">
			{text}
			<DocsBubble path={docsPath} tooltip={tooltip} />
		</span>
	);
}

type TextProps = DocsProps &
	PropsWithChildren<{
		/** Makes this component a label instead of a span. */
		readonly htmlFor?: string;
	}>;
