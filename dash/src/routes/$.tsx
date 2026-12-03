import { createFileRoute, notFound } from "@tanstack/react-router";
import { NotFound } from "@/components/route-errors.tsx";
import { pageHead } from "@/lib/head.ts";

export const Route = createFileRoute("/$")({
	head: () => pageHead({ description: "The page you're looking for could not be found.", title: "Page Not Found" }),
	loader: () => {
		throw notFound();
	},
	notFoundComponent: NotFound,
});
