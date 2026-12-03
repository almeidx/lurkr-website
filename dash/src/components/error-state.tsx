import { Surface, Typography } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function ErrorState({ statusCode, title, description, children }: ErrorStateProps) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center px-4">
			<Surface className="rounded-2xl px-8 py-12 text-center">
				<div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-default">
					<span className="text-4xl font-extrabold text-default-foreground">{statusCode}</span>
				</div>

				<Typography
					align="center"
					className="mb-3"
					render={({ children, ...domProps }) => <h2 {...domProps}>{children}</h2>}
					type="h3"
				>
					{title}
				</Typography>
				<p className="mx-auto mb-8 max-w-sm text-muted">{description}</p>

				{children}
			</Surface>
		</div>
	);
}

type ErrorStateProps = PropsWithChildren<{
	readonly statusCode: number;
	readonly title: string;
	readonly description: string;
}>;
