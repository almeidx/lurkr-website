import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { currentPlanQueryOptions } from "@/modules/premium/api.ts";
import { PremiumPage } from "@/modules/premium/premium-page.tsx";

export const Route = createFileRoute("/premium/")({
	component: PremiumPage,
	head: () =>
		pageHead({
			description:
				"Support Lurkr development and get increased configuration limits. All features are free - premium just helps keep Lurkr running.",
			title: "Support Lurkr",
		}),
	loader: ({ context }) => prefetch(context.queryClient, currentPlanQueryOptions()),
});
