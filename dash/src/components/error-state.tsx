import type { PropsWithChildren } from "react";
import { CutHeading, CutText } from "@/components/cut-text.tsx";

export function ErrorState({ statusCode, title, description, children }: ErrorStateProps) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
			<p aria-hidden className="cut-1">
				<CutText>{String(statusCode)}</CutText>
			</p>

			<CutHeading as="h2" size={2}>
				{title}
			</CutHeading>
			<p className="mb-4 max-w-[46ch] text-xl font-medium">{description}</p>

			{children}
		</div>
	);
}

type ErrorStateProps = PropsWithChildren<{
	readonly statusCode: number;
	readonly title: string;
	readonly description: string;
}>;
