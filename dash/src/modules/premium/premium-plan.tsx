import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import { CutHeading } from "@/components/cut-text.tsx";
import { ExternalLink } from "@/components/external-link.tsx";
import { LurkrMark } from "@/components/lurkr-mark.tsx";
import { PATREON_URL } from "@/lib/shared-links.ts";
import type { Plan } from "@/modules/premium/plans.ts";

const buttonClasses = buttonVariants({ fullWidth: true, size: "lg", variant: "primary" });

export function PremiumPlan({ isCurrent, plan }: PremiumPlanProps) {
	const { buttonText, funny, key, label, perks, price } = plan;

	return (
		<Card className={clsx("plan", `plan--${key}`)}>
			<div className="plan__top">
				<LurkrMark className="plan__mark h-36 w-auto drop-shadow-[0_5px_8px_#0523443d]" palette={key} />
				{isCurrent ? (
					<Chip className="absolute top-4 right-4 bg-navy text-paper" size="lg">
						Current plan
					</Chip>
				) : null}
			</div>

			<Card.Header className="gap-3 px-6 pt-2">
				<CutHeading as="h2" size={2}>
					{label}
				</CutHeading>
				<p className="text-5xl leading-none font-extrabold tracking-tight tabular-nums">
					${price}
					<span className="ml-2 text-base font-semibold tracking-normal">a month</span>
				</p>
				<p className="text-muted">{price ? "Billed monthly via Patreon" : "Free forever"}</p>
			</Card.Header>

			<Card.Content className="flex-1 px-6 py-5">
				<ul className="flex flex-col gap-2.5 text-base">
					{perks.map((perk) => (
						<li className="flex items-start gap-3" key={perk}>
							<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-(--tick) text-navy">
								<Check aria-hidden />
							</span>
							{perk}
						</li>
					))}

					<li className="flex items-start gap-3 text-muted">
						<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-default">
							<Xmark aria-label="Not included:" />
						</span>
						{funny}
					</li>
				</ul>
			</Card.Content>

			<Card.Footer className="px-6 pb-6">
				{price ? (
					<ExternalLink aria-disabled={isCurrent} className={buttonClasses} href={PATREON_URL}>
						{buttonText}
					</ExternalLink>
				) : (
					<Link aria-disabled={isCurrent} className={buttonClasses} to="/guilds">
						{buttonText}
					</Link>
				)}
			</Card.Footer>
		</Card>
	);
}

interface PremiumPlanProps {
	readonly isCurrent: boolean;
	readonly plan: Plan;
}
