import { Card, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren, ReactNode } from "react";

export function SidebarSection({ title, titleAction, children }: SidebarSectionProps) {
	return (
		<Card>
			{/* As tall as a title action, so titles sit on one line with or without one */}
			<Card.Header className="min-h-8 flex-row items-center justify-between">
				<h2 className={typographyVariants({ type: "h3" }).base()}>{title}</h2>
				{titleAction}
			</Card.Header>

			<Card.Content>{children}</Card.Content>
		</Card>
	);
}

/** A section while its content loads, with `rows` lines of it. */
export function SidebarSectionSkeleton({ rows }: { readonly rows: number }) {
	return (
		<Card>
			<Card.Header className="min-h-8 flex-row items-center">
				<Skeleton className="h-4 w-32 rounded-lg" />
			</Card.Header>

			<Card.Content className="gap-4">
				{Array.from({ length: rows }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-7 w-full rounded-lg" key={index} />
				))}
			</Card.Content>
		</Card>
	);
}

type SidebarSectionProps = PropsWithChildren<{ readonly title: string; readonly titleAction?: ReactNode }>;
