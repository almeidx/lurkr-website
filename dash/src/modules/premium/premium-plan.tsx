import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import { ExternalLink } from "@/components/external-link.tsx";
import { PATREON_URL } from "@/lib/shared-links.ts";
import type { Plan } from "@/modules/premium/plans.ts";

export function PremiumPlan({ isCurrent, plan }: PremiumPlanProps) {
	const { buttonText, funny, gradient, img, isPopular, label, perks, price } = plan;
	const name = `Lurkr ${label}`;
	const buttonClasses = buttonVariants({
		fullWidth: true,
		size: "lg",
		variant: isPopular ? "primary" : gradient ? "secondary" : "tertiary",
	});

	const card = (
		<Card
			className={gradient ? "h-full rounded-[calc(var(--radius-2xl)-2px)]" : "h-full border border-border-secondary"}
		>
			<Card.Header className="relative flex-col items-center gap-3 pt-6">
				{isCurrent ? (
					<Chip className="absolute -top-1" color="accent" variant="primary">
						Current Plan
					</Chip>
				) : isPopular ? (
					// The wider padding keeps the label off the dark end of the gradient, where black text drops under 4.5:1
					<Chip className="absolute -top-1 bg-gradient-lurkr-ultimate px-3 font-semibold text-black">
						Increased Limits
					</Chip>
				) : null}

				<img alt={`${name} premium plan`} className="size-28 md:size-32" height={128} src={img} width={128} />

				<Card.Title className="text-center text-2xl font-bold md:text-3xl">{name}</Card.Title>
			</Card.Header>

			<Card.Content className="flex flex-1 flex-col gap-8 px-6">
				<div className="text-center">
					<div className="flex items-baseline justify-center gap-1">
						<span className="text-5xl font-bold tracking-tight">${price}</span>
						<span className="text-lg text-muted">/month</span>
					</div>
					<p className="mt-1 text-sm text-muted">{gradient ? "Billed monthly via Patreon" : "Free forever"}</p>
				</div>

				<div className="flex-1 space-y-4">
					{perks.map((perk) => (
						<div className="flex items-start gap-3" key={perk}>
							<div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success-soft">
								<Check aria-hidden className="size-4 text-success-soft-foreground" />
							</div>
							<span className="py-0.5 text-sm">{perk}</span>
						</div>
					))}

					<div className="flex items-start gap-3">
						<div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-default">
							<Xmark aria-hidden className="size-4 text-muted" />
						</div>
						<span className="py-0.5 text-sm text-muted">{funny}</span>
					</div>
				</div>
			</Card.Content>

			<Card.Footer className="px-6 pt-4 pb-6">
				{gradient ? (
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

	return (
		<div className={clsx("relative flex-1", isPopular && "md:-mt-4 md:mb-4")}>
			{gradient ? (
				<>
					{/* Gradient glow behind card */}
					<div className={clsx("absolute -inset-1 -z-10 rounded-3xl opacity-50 blur-md", gradient.background)} />

					{/* Gradient border wrapper */}
					<div className={clsx("h-full overflow-hidden rounded-2xl p-0.5", gradient.background)}>{card}</div>
				</>
			) : (
				card
			)}
		</div>
	);
}

interface PremiumPlanProps {
	readonly isCurrent: boolean;
	readonly plan: Plan;
}
