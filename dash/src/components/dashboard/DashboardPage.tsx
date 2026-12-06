import { Typography } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";

export function DashboardPage({ children, description, title }: DashboardPageProps) {
	return (
		<div className="flex w-full min-w-0 flex-col gap-5 p-4">
			<div className="space-y-1">
				<h2 className={typographyVariants({ type: "h3" }).base()}>{title}</h2>

				{description && (
					<Typography color="muted" type="body-sm">
						{description}
					</Typography>
				)}
			</div>

			{children}
		</div>
	);
}

type DashboardPageProps = PropsWithChildren<{
	readonly description?: string;
	readonly title: string;
}>;
