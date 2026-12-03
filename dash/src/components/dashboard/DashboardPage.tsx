import { Typography } from "@heroui/react";
import type { PropsWithChildren } from "react";

export function DashboardPage({ children, description, title }: DashboardPageProps) {
	return (
		<div className="flex w-full flex-col gap-5 p-4">
			<div className="space-y-1">
				<Typography render={({ children, ...domProps }) => <h2 {...domProps}>{children}</h2>} type="h3">
					{title}
				</Typography>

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
