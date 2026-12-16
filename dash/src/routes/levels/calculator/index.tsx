import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { CalculatorPage } from "@/modules/calculator/calculator-page.tsx";

export const Route = createFileRoute("/levels/calculator/")({
	component: CalculatorPage,
	head: () =>
		pageHead({
			description: "Calculate how much you need to chat instead of lurking in order to reach the level you want!",
			title: "Leveling Calculator",
		}),
});
