import MathOperations from "~icons/gravity-ui/math-operations";
import SquareChartColumn from "~icons/gravity-ui/square-chart-column";
import Stopwatch from "~icons/gravity-ui/stopwatch";
import Thunderbolt from "~icons/gravity-ui/thunderbolt";
import { Faq, type FrequentQuestion } from "@/components/faq.tsx";
import { PageHeader } from "@/components/page-header.tsx";
import { Calculator } from "@/modules/calculator/calculator.tsx";
import { describeXpCurve, XP_CURVE_PRESETS } from "@/modules/xp-curve/xp-curve.ts";

const FAQ: readonly FrequentQuestion[] = [
	{
		answer:
			"XP is awarded per message based on a random value between your Min and Max XP settings (default 15 and 40, respectively). This calculation happens only once per interval (default 60 seconds) to ensure fair progression and prevent spam. The calculator estimates the time from how many of your messages a day earn XP, and also shows the fastest possible time: a message the moment each cooldown ends.",
		icon: MathOperations,
		question: "How is XP calculated?",
	},
	{
		answer:
			"The Leveling Multiplier directly affects how fast users level up. A multiplier of 2.0x means users will level up twice as fast, requiring half the usual number of messages. A multiplier of 0.5x makes leveling twice as slow.",
		icon: Thunderbolt,
		question: "What does the leveling multiplier do?",
	},
	{
		answer:
			"The cooldown (XP Gain Interval) exists to prevent users from spamming short messages just to gain XP. It encourages meaningful conversation by limiting XP gain to a set interval, regardless of how many messages are sent within that time.",
		icon: Stopwatch,
		question: "Why is there a cooldown?",
	},
	{
		answer: `Every level requires more total XP than the one before it. How much more depends on the server's XP curve: on the default one, ${describeXpCurve(XP_CURVE_PRESETS.lurkr)} XP for level n, each level takes more XP than the last, so higher levels take significantly longer to reach. Server admins can change the curve in the dashboard, so pick the curve your server uses in the calculator: a preset, or the coefficients of a custom one.`,
		icon: SquareChartColumn,
		question: "How is the required XP determined?",
	},
];

export function CalculatorPage() {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-4 py-12 text-foreground">
			<PageHeader title="Level Calculator">
				Calculate how much you need to chat instead of lurking in order to reach the level you want!
			</PageHeader>

			<main className="flex w-full max-w-5xl flex-col items-center justify-center gap-4">
				<Calculator />
			</main>

			<Faq questions={FAQ} />
		</div>
	);
}
