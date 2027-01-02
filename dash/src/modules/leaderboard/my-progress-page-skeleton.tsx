import { Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { ReactNode } from "react";

export function MyProgressPageSkeleton() {
	return (
		<MyProgressFrame description={<Skeleton className="h-10 w-full max-w-md rounded-lg sm:h-5" />}>
			<Skeleton className="size-full max-h-96 rounded-2xl" />
		</MyProgressFrame>
	);
}

export function MyProgressFrame({ children, description }: MyProgressFrameProps) {
	return (
		<div className="mx-auto my-4 w-full max-w-7xl space-y-6 px-4 text-foreground">
			<header className="space-y-2">
				<h1 className={typographyVariants({ type: "h3" }).base()}>Leveling Progress</h1>
				<div className="text-sm text-muted">{description}</div>
			</header>

			<div>
				<p className="mb-2 text-sm text-muted">Number of messages that qualified for experience points each day.</p>

				<div className="h-64">{children}</div>
			</div>
		</div>
	);
}

interface MyProgressFrameProps {
	readonly children: ReactNode;
	readonly description: ReactNode;
}
