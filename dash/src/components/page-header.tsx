import { Typography } from "@heroui/react";
import type { ReactNode } from "react";

/** The title of a public page and, under it, the sentence that says what the page is for. */
export function PageHeader({ children, title }: { readonly children: ReactNode; readonly title: string }) {
	return (
		<header className="flex flex-col items-center justify-center gap-4 text-center">
			<Typography
				align="center"
				className="bg-linear-to-br from-foreground to-foreground/50 bg-clip-text text-transparent"
				type="h1"
			>
				{title}
			</Typography>

			<p className="max-w-lg text-center text-xl leading-relaxed tracking-tight text-muted">{children}</p>
		</header>
	);
}
