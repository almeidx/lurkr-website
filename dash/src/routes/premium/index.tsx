import { Accordion, Typography } from "@heroui/react";
import { linkVariants, typographyVariants } from "@heroui/styles";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { Suspense } from "react";
import ArrowsExpand from "~icons/gravity-ui/arrows-expand";
import Clock from "~icons/gravity-ui/clock";
import LockOpen from "~icons/gravity-ui/lock-open";
import Person from "~icons/gravity-ui/person";
import lurkrFreeImg from "@/assets/premium-plans/lurkr-free.webp";
import lurkrMaxImg from "@/assets/premium-plans/lurkr-max.webp";
import lurkrUltimateImg from "@/assets/premium-plans/lurkr-ultimate.webp";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { ComparisonTable } from "@/modules/premium/comparison-table.tsx";
import { configLimitFeatures, extraFeatures } from "@/modules/premium/features.ts";
import { PremiumPlan } from "@/modules/premium/premium-plan.tsx";
import { PremiumTier } from "@/modules/session/api.ts";
import { SUPPORT_SERVER_INVITE } from "@/shared-links.ts";
import { Time } from "@/utils/time.ts";

const finePrintLinkClasses = linkVariants().base({ className: "text-muted underline hover:text-foreground" });

const getCurrentPlan = createServerFn().handler(async () => {
	try {
		return await api.get("users/@me/premium").json<CurrentPlanResponse>();
	} catch (error) {
		if (!isHTTPError(error) || error.response.status !== 401) {
			console.error("Failed to load the current premium plan", error);
		}

		return null;
	}
});

/** The signed-in user's plan, or `null` without a user or when it failed to load. */
function currentPlanQueryOptions() {
	return queryOptions({
		queryFn: async () => getCurrentPlan(),
		queryKey: queryKeys.userPremium(),
		staleTime: 2 * Time.Minutes,
	});
}

export const Route = createFileRoute("/premium/")({
	component: Premium,
	head: () =>
		pageHead({
			description:
				"Support Lurkr development and get increased configuration limits. All features are free - premium just helps keep Lurkr running.",
			title: "Support Lurkr",
		}),
	loader: ({ context }) => prefetch(context.queryClient, currentPlanQueryOptions()),
});

function Premium() {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-4 py-12 text-foreground">
			<header className="flex flex-col items-center justify-center gap-4 text-center">
				<Typography
					align="center"
					className="bg-linear-to-br from-foreground to-foreground/50 bg-clip-text text-transparent"
					type="h1"
				>
					Support Lurkr Development
				</Typography>

				<p className="max-w-lg text-center text-xl leading-relaxed tracking-tight text-muted">
					All features are free, forever. Supporting us just gets you increased limits and helps keep Lurkr running.
				</p>
			</header>

			{/* The plans are the same for everyone: only the badge of the user's plan waits for it */}
			<Suspense fallback={<PremiumPlans plan={null} />}>
				<CurrentPremiumPlans />
			</Suspense>

			<p className="max-w-prose text-center text-sm text-balance text-muted">
				Purchases are subject to our{" "}
				<Link className={finePrintLinkClasses} to="/terms">
					Terms of Service
				</Link>{" "}
				&{" "}
				<Link className={finePrintLinkClasses} to="/privacy">
					Privacy Policy
				</Link>{" "}
				and to the{" "}
				<a
					className={finePrintLinkClasses}
					href="https://www.patreon.com/policy/legal"
					rel="external noopener noreferrer"
					target="_blank"
				>
					Terms of Service
				</a>{" "}
				and{" "}
				<a
					className={finePrintLinkClasses}
					href="https://support.patreon.com/hc/articles/205032045-Patreon-s-refund-policy"
					rel="external noopener noreferrer"
					target="_blank"
				>
					Refund Policy
				</a>{" "}
				of Patreon, Inc.
			</p>

			<div className="flex w-full flex-col items-center gap-8">
				<div className="text-center">
					<h2 className={typographyVariants({ align: "center", type: "h3" }).base({ className: "md:text-3xl" })}>
						Compare Plans
					</h2>
					<p className="mt-2 text-muted">See the increased limits you get for supporting us</p>
				</div>

				<div className="flex w-full flex-col items-center gap-8">
					<ComparisonTable features={configLimitFeatures} section="Configuration Limits" />
					<ComparisonTable features={extraFeatures} section="Extras" />
				</div>
			</div>

			<div className="flex w-full max-w-3xl flex-col items-center gap-6">
				<h2 className={typographyVariants({ align: "center", type: "h3" }).base({ className: "md:text-3xl" })}>
					Frequently Asked Questions
				</h2>

				<Accordion className="w-full">
					<Accordion.Item id="subscription-expiry">
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<Clock className="text-muted" />
									What happens if my subscription runs out?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								Currently, your server configured with premium limits will retain those settings (even if they exceed
								free limits) and continue to work. This may change in the future, but for now your configuration stays
								intact.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>

					<Accordion.Item id="limit-increase">
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<ArrowsExpand className="text-muted" />
									The premium limits are not enough!
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								You can join the{" "}
								<a
									className={linkVariants().base({ className: "underline" })}
									href={SUPPORT_SERVER_INVITE}
									rel="external noopener noreferrer"
									target="_blank"
								>
									support server
								</a>
								, explain your use case, and mention @almeida or @cmddata to request a bigger limit increase.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>

					<Accordion.Item id="paywalling">
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<LockOpen className="text-muted" />
									Will features become paywalled?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								No. This would go against the philosophy of Lurkr. We created premium tiers because running the bot
								still has costs for us, but all features will always remain free.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>

					<Accordion.Item id="target-audience">
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<Person className="text-muted" />
									Who is this for?
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>
								The Max plan is for users who want to support the development of Lurkr while gaining some benefits
								compared to the free plan. The Ultimate plan is primarily made for larger servers that need higher
								configuration limits.
							</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
				</Accordion>
			</div>
		</div>
	);
}

function CurrentPremiumPlans() {
	const { data } = useSuspenseQuery(currentPlanQueryOptions());

	return <PremiumPlans plan={data?.plan ?? null} />;
}

function PremiumPlans({ plan }: { readonly plan: PremiumTier | null }) {
	return (
		// The plans stretch to one height: their borders are not equally thick, so their own heights differ by 2px
		<div className="grid w-full max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 md:gap-8">
			<PremiumPlan
				buttonText="Stay Free"
				funny="Buys you groceries…"
				img={lurkrFreeImg}
				isCurrent={plan === PremiumTier.None}
				name="Lurkr Free"
				perks={["All features included", "Standard configuration limits", "Community support"]}
				price={0}
				tier={0}
			/>

			<PremiumPlan
				buttonText="Support Us"
				funny="Helps you pay taxes…"
				img={lurkrUltimateImg}
				isCurrent={plan === PremiumTier.Guild}
				isPopular
				name="Lurkr Ultimate"
				perks={["Increased limits for a whole server", "Everything from Lurkr Max", "Directly support development!"]}
				price={5}
				tier={2}
			/>

			<PremiumPlan
				buttonText="Get Max"
				funny="Kisses you goodnight…"
				img={lurkrMaxImg}
				isCurrent={plan === PremiumTier.Basic}
				name="Lurkr Max"
				perks={["No tips on /level command", "Patreon role in support server", "Premium support"]}
				price={1}
				tier={1}
			/>
		</div>
	);
}

interface CurrentPlanResponse {
	plan: PremiumTier;
}
