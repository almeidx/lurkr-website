import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { PrivacyPage } from "@/modules/legal/privacy-page.tsx";

export const Route = createFileRoute("/privacy")({
	component: PrivacyPage,
	head: () =>
		pageHead({
			description:
				"See our privacy policy to learn how we collect, use, and protect your information when you use our services.",
			title: "Privacy Policy",
		}),
});
