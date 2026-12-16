import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { backgroundKnownFromUser, userApiKeysQueryOptions, userBackgroundQueryOptions } from "@/modules/profile/api.ts";
import { ProfilePageSkeleton } from "@/modules/profile/profile-page-skeleton.tsx";
import { ProfilePage } from "@/modules/profile/profile-page.tsx";
import { currentUserQueryOptions, userAdminGuildsQueryOptions } from "@/modules/session/api.ts";
import { requireSignIn } from "@/modules/session/protected-routes.ts";

export const Route = createFileRoute("/profile/")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
	component: ProfilePage,
	head: () =>
		pageHead({
			description: "Manage your Lurkr profile settings and rank card customization.",
			title: "Profile",
		}),
	loader: ({ context }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		if (!backgroundKnownFromUser(context.queryClient.getQueryData(currentUserQueryOptions().queryKey))) {
			prefetch(context.queryClient, userBackgroundQueryOptions());
		}
		prefetch(context.queryClient, userAdminGuildsQueryOptions());
		prefetch(context.queryClient, userApiKeysQueryOptions());
	},
	pendingComponent: ProfilePageSkeleton,
});
