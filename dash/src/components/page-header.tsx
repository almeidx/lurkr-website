import type { ReactNode } from "react";
import { CutHeading } from "@/components/cut-text.tsx";

/** The title of a public page and, under it, the sentence that says what the page is for. */
export function PageHeader({ children, title }: { readonly children?: ReactNode; readonly title: string }) {
	return (
		<header className="flex flex-col items-start gap-5">
			<CutHeading as="h1" size={1}>
				{title}
			</CutHeading>

			{children ? <p className="max-w-[46ch] text-xl leading-snug font-medium">{children}</p> : null}
		</header>
	);
}
