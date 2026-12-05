import { Surface } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";

export function ErrorState({ statusCode, title, description, children }: ErrorStateProps) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center px-4">
			<Surface className="rounded-2xl px-8 py-12 text-center">
				<div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-default">
					<span className="text-4xl font-extrabold text-default-foreground">{statusCode}</span>
				</div>

				<h2 className={typographyVariants({ align: "center", type: "h3" }).base({ className: "mb-3" })}>{title}</h2>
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
