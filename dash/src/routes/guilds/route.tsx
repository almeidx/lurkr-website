import { createFileRoute } from "@tanstack/react-router";
import { requireSignIn } from "@/lib/protected-routes.ts";

export const Route = createFileRoute("/guilds")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
});
