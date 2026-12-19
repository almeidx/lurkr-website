import { linkVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Suspense } from "react";
import ArrowsExpand from "~icons/gravity-ui/arrows-expand";
import Clock from "~icons/gravity-ui/clock";
import LockOpen from "~icons/gravity-ui/lock-open";
import Person from "~icons/gravity-ui/person";
import Star from "~icons/gravity-ui/star";
import { Announcement } from "@/components/announcement.tsx";
import { CutHeading } from "@/components/cut-text.tsx";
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
		<main id="content" className="container mx-auto flex flex-col gap-14 px-4 py-12 text-foreground">
			<PageHeader title="Same features. Higher limits.">
				All features are free, forever. Supporting us just gets you increased limits and helps keep Lurkr running.
			</PageHeader>

			<Announcement icon={Star} title="Got Ultimate?" tone="tip">
				It covers one server. Run <code className="rounded-md bg-navy/10 px-1.5 py-0.5">/activatepremium</code> in the
				one that should get the higher limits.
			</Announcement>

			<div className="flex flex-col gap-6">
				{/* The plans are the same for everyone: only the badge of the user's plan waits for it */}
				<Suspense fallback={<PremiumPlans current={null} />}>
					<CurrentPremiumPlans />
				</Suspense>

				<p className="max-w-[80ch] text-sm text-muted">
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
			</div>

			<section className="flex flex-col items-start gap-8">
				<CutHeading as="h2" size={2}>
					What you get
				</CutHeading>

				<ComparisonTable features={configLimitFeatures} section="Configuration limits" />
				<ComparisonTable features={extraFeatures} section="Extras" />
			</section>

			<Faq questions={FAQ} />
		</main>
	);
}

function CurrentPremiumPlans() {
	const { data } = useSuspenseQuery(currentPlanQueryOptions());

	return <PremiumPlans current={data?.plan ?? null} />;
}

function PremiumPlans({ current }: { readonly current: PremiumTier | null }) {
	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			{PLAN_CARDS.map((plan) => (
				<PremiumPlan isCurrent={plan.tier === current} key={plan.tier} plan={plan} />
			))}
		</div>
	);
}
