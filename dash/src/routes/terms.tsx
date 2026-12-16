import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { TermsPage } from "@/modules/legal/terms-page.tsx";

export const Route = createFileRoute("/terms")({
	component: TermsPage,
	head: () =>
		pageHead({
			description:
				"See our terms and conditions to learn about the rules and guidelines you must follow when using our services.",
			title: "Terms of Service",
		}),
});
