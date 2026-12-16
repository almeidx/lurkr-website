import { linkVariants, typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Suspense } from "react";
import ArrowsExpand from "~icons/gravity-ui/arrows-expand";
import Clock from "~icons/gravity-ui/clock";
import LockOpen from "~icons/gravity-ui/lock-open";
import Person from "~icons/gravity-ui/person";
import { ExternalLink } from "@/components/external-link.tsx";
import { Faq, type FrequentQuestion } from "@/components/faq.tsx";
import { PageHeader } from "@/components/page-header.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import { currentPlanQueryOptions } from "@/modules/premium/api.ts";
import { ComparisonTable } from "@/modules/premium/comparison-table.tsx";
import { configLimitFeatures, extraFeatures } from "@/modules/premium/features.ts";
import { PLAN_CARDS } from "@/modules/premium/plans.ts";
import { PremiumPlan } from "@/modules/premium/premium-plan.tsx";
import type { PremiumTier } from "@/modules/session/api-types.ts";

const finePrintLinkClasses = linkVariants().base({ className: "text-muted underline hover:text-foreground" });

const FAQ: readonly FrequentQuestion[] = [
	{
		answer:
			"Currently, your server configured with premium limits will retain those settings (even if they exceed free limits) and continue to work. This may change in the future, but for now your configuration stays intact.",
		icon: Clock,
		id: "subscription-expiry",
		question: "What happens if my subscription runs out?",
	},
	{
		answer: (
			<>
				You can join the{" "}
				<ExternalLink className={linkVariants().base({ className: "underline" })} href={SUPPORT_SERVER_INVITE}>
					support server
				</ExternalLink>
				, explain your use case, and mention @almeida or @cmddata to request a bigger limit increase.
			</>
		),
		icon: ArrowsExpand,
		id: "limit-increase",
		question: "The premium limits are not enough!",
	},
	{
		answer:
			"No. This would go against the philosophy of Lurkr. We created premium tiers because running the bot still has costs for us, but all features will always remain free.",
		icon: LockOpen,
		id: "paywalling",
		question: "Will features become paywalled?",
	},
	{
		answer:
			"The Max plan is for users who want to support the development of Lurkr while gaining some benefits compared to the free plan. The Ultimate plan is primarily made for larger servers that need higher configuration limits.",
		icon: Person,
		id: "target-audience",
		question: "Who is this for?",
	},
];

export function PremiumPage() {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-4 py-12 text-foreground">
			<PageHeader title="Support Lurkr Development">
				All features are free, forever. Supporting us just gets you increased limits and helps keep Lurkr running.
			</PageHeader>

			{/* The plans are the same for everyone: only the badge of the user's plan waits for it */}
			<Suspense fallback={<PremiumPlans current={null} />}>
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
				<ExternalLink className={finePrintLinkClasses} href="https://www.patreon.com/policy/legal">
					Terms of Service
				</ExternalLink>{" "}
				and{" "}
				<ExternalLink
					className={finePrintLinkClasses}
					href="https://support.patreon.com/hc/articles/205032045-Patreon-s-refund-policy"
				>
					Refund Policy
				</ExternalLink>{" "}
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

			<Faq questions={FAQ} />
		</div>
	);
}

function CurrentPremiumPlans() {
	const { data } = useSuspenseQuery(currentPlanQueryOptions());

	return <PremiumPlans current={data?.plan ?? null} />;
}

function PremiumPlans({ current }: { readonly current: PremiumTier | null }) {
	return (
		// The plans stretch to one height: their borders are not equally thick, so their own heights differ by 2px
		<div className="grid w-full max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 md:gap-8">
			{PLAN_CARDS.map((plan) => (
				<PremiumPlan isCurrent={plan.tier === current} key={plan.tier} plan={plan} />
			))}
		</div>
	);
}
