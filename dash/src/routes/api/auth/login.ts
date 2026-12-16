import { createFileRoute } from "@tanstack/react-router";
import { startSignIn } from "@/modules/session/oauth.ts";

export const Route = createFileRoute("/api/auth/login")({
	server: { handlers: { GET: startSignIn } },
});
