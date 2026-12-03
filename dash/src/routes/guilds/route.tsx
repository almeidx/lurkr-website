import { createFileRoute } from "@tanstack/react-router";
import { requireSignIn } from "@/lib/protected-routes.ts";

export const Route = createFileRoute("/guilds")({
	beforeLoad: async ({ location, preload }) => requireSignIn({ data: { location, preload } }),
});
