import { createFileRoute } from "@tanstack/react-router";
import { prefetch } from "@/lib/query-client.ts";
import { homepageQueryOptions } from "@/modules/home/api.ts";
import { HomePage } from "@/modules/home/home-page.tsx";
import { getWrappedNoticeYear } from "@/modules/home/wrapped.ts";

export const Route = createFileRoute("/")({
	component: Home,
	loader: ({ context }) => {
		prefetch(context.queryClient, homepageQueryOptions());

		// Known before the page renders, so the notice doesn't push the page down by appearing later
		return { wrappedNoticeYear: getWrappedNoticeYear() };
	},
});

function Home() {
	const { wrappedNoticeYear } = Route.useLoaderData();

	return <HomePage wrappedNoticeYear={wrappedNoticeYear} />;
}
