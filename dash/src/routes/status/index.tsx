import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { statusQueryOptions } from "@/modules/status/api.ts";
import { StatusPageSkeleton } from "@/modules/status/status-page-skeleton.tsx";
import { StatusPage } from "@/modules/status/status-page.tsx";

export const Route = createFileRoute("/status/")({
	component: StatusPage,
	head: () =>
		pageHead({
			description: "Check if the bot is online in your server or is currently having issues!",
			title: "Status",
		}),
	loader: ({ context }) => prefetch(context.queryClient, statusQueryOptions()),
	pendingComponent: StatusPageSkeleton,
});
