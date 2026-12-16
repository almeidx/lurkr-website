import { createFileRoute } from "@tanstack/react-router";
import { finishSignIn } from "@/modules/session/oauth.ts";

export const Route = createFileRoute("/api/auth/callback")({
	server: { handlers: { GET: finishSignIn } },
});
