import { Accordion, Typography } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { createFileRoute } from "@tanstack/react-router";
import MathOperations from "~icons/gravity-ui/math-operations";
import SquareChartColumn from "~icons/gravity-ui/square-chart-column";
import Stopwatch from "~icons/gravity-ui/stopwatch";
import Thunderbolt from "~icons/gravity-ui/thunderbolt";
import { pageHead } from "@/lib/head.ts";
import { Calculator } from "@/modules/calculator/calculator.tsx";
import { XP_CURVE_PRESETS } from "@/modules/dashboard/limits.ts";
import { describeXpCurve } from "@/modules/xp-curve/xp-curve.ts";

export const Route = createFileRoute("/levels/calculator/")({
	component: CalculatorPage,
	head: () =>
		pageHead({
			description: "Calculate how much you need to chat instead of lurking in order to reach the level you want!",
			title: "Leveling Calculator",
		}),
});

function CalculatorPage() {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-4 py-12 text-foreground">
			<header className="flex flex-col items-center justify-center gap-4 text-center">
				<Typography
					align="center"
					className="bg-linear-to-br from-foreground to-foreground/50 bg-clip-text text-transparent"
					type="h1"
				>
					Level Calculator
				</Typography>

				<p className="max-w-lg text-center text-xl leading-relaxed tracking-tight text-muted">
					Calculate how much you need to chat instead of lurking in order to reach the level you want!
				</p>
			</header>

			<main className="flex w-full max-w-5xl flex-col items-center justify-center gap-4">
				<Calculator />
			</main>

			<div className="flex w-full max-w-3xl flex-col items-center gap-6">
				<h2 className={typographyVariants({ align: "center", type: "h3" }).base({ className: "md:text-3xl" })}>
					Frequently Asked Questions
				</h2>

				<Accordion className="w-full">
					<Accordion.Item>
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<MathOperations className="text-muted" />
									How is XP calculated?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								XP is awarded per message based on a random value between your Min and Max XP settings (default 15 and
								40, respectively). This calculation happens only once per interval (default 60 seconds) to ensure fair
								progression and prevent spam. The calculator estimates the time from how many of your messages a day
								earn XP, and also shows the fastest possible time: a message the moment each cooldown ends.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
					<Accordion.Item>
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<Thunderbolt className="text-muted" />
									What does the leveling multiplier do?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								The Leveling Multiplier directly affects how fast users level up. A multiplier of 2.0x means users will
								level up twice as fast, requiring half the usual number of messages. A multiplier of 0.5x makes leveling
								twice as slow.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
					<Accordion.Item>
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<Stopwatch className="text-muted" />
									Why is there a cooldown?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								The cooldown (XP Gain Interval) exists to prevent users from spamming short messages just to gain XP. It
								encourages meaningful conversation by limiting XP gain to a set interval, regardless of how many
								messages are sent within that time.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
					<Accordion.Item>
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<SquareChartColumn className="text-muted" />
									How is the required XP determined?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								Every level requires more total XP than the one before it. How much more depends on the server's XP
								curve: on the default one, {describeXpCurve(XP_CURVE_PRESETS.lurkr)} XP for level n, each level takes
								more XP than the last, so higher levels take significantly longer to reach. Server admins can change the
								curve in the dashboard, so pick the curve your server uses in the calculator: a preset, or the
								coefficients of a custom one.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
				</Accordion>
			</div>
		</div>
	);
}
