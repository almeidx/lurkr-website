import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header.tsx";

export function MyProgressPageSkeleton() {
	return (
		<MyProgressFrame>
			<Skeleton className="size-full rounded-3xl" />
		</MyProgressFrame>
	);
}

export function MyProgressFrame({ children }: { readonly children: ReactNode }) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-10 px-4 py-12 text-foreground">
			<PageHeader title="Your progress">Number of messages that qualified for experience points each day.</PageHeader>

			<div className="h-96 w-full">{children}</div>
		</main>
	);
}
