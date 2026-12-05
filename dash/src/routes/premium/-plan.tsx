import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import ChartLine from "~icons/gravity-ui/chart-line";
import Check from "~icons/gravity-ui/check";
import Xmark from "~icons/gravity-ui/xmark";
import { PATREON_URL } from "@/shared-links.ts";

export function PremiumPlan({
	buttonText,
	funny,
	img,
	name,
	perks,
	price,
	regular,
	tier,
	isCurrent,
	isPopular,
}: PremiumPlanProps) {
	const isExternal = tier !== 0;
	const href = isExternal ? PATREON_URL : "/guilds";

	return (
		<div className={clsx("relative flex-1", isPopular && "md:-mt-4 md:mb-4")}>
			{/* Gradient glow behind card */}
			{tier !== 0 && (
				<div
					className={clsx(
						"absolute -inset-1 -z-10 rounded-3xl opacity-50 blur-md",
						tier === 1 && "bg-linear-to-br from-[#aad6c6] via-[#fa9079] to-[#74da9c]",
						tier === 2 && "bg-linear-to-br from-[#a2fbec] via-[#f985ff] to-[#4d54fe]",
					)}
				/>
			)}

			{/* Gradient border wrapper */}
			{tier === 0 ? (
				<Card className="h-full border border-border-secondary">
					<CardContent
						buttonText={buttonText}
						funny={funny}
						href={href}
						img={img}
						isCurrent={isCurrent}
						isExternal={isExternal}
						isPopular={isPopular}
						name={name}
						perks={perks}
						price={price}
						regular={regular}
					/>
				</Card>
			) : (
				<div
					className={clsx(
						"h-full overflow-hidden rounded-2xl p-0.5",
						tier === 1 && "bg-linear-to-br from-[#aad6c6] via-[#fa9079] to-[#74da9c]",
						tier === 2 && "bg-linear-to-br from-[#a2fbec] via-[#f985ff] to-[#4d54fe]",
					)}
				>
					<Card className="h-full rounded-[calc(var(--radius-2xl)-2px)]">
						<CardContent
							buttonText={buttonText}
							funny={funny}
							href={href}
							img={img}
							isCurrent={isCurrent}
							isExternal={isExternal}
							isPopular={isPopular}
							name={name}
							perks={perks}
							price={price}
							regular={regular}
						/>
					</Card>
				</div>
			)}
		</div>
	);
}

function CardContent({
	isPopular,
	isCurrent,
	img,
	name,
	price,
	perks,
	regular,
	funny,
	isExternal,
	href,
	buttonText,
}: CardContentProps) {
	const buttonClasses = buttonVariants({
		fullWidth: true,
		size: "lg",
		variant: isPopular ? "primary" : isExternal ? "secondary" : "tertiary",
	});

	return (
		<>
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
					<p className="mt-1 text-sm text-muted">{price === 0 ? "Free forever" : "Billed monthly via Patreon"}</p>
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

					{regular?.map((perk) => (
						<div className="flex items-start gap-3" key={perk}>
							<div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-warning-soft">
								<ChartLine aria-hidden className="size-4 text-warning-soft-foreground" />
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
				{isExternal ? (
					<a
						aria-disabled={isCurrent}
						className={buttonClasses}
						href={href}
						rel="external noopener noreferrer"
						target="_blank"
					>
						{buttonText}
					</a>
				) : (
					<Link aria-disabled={isCurrent} className={buttonClasses} to="/guilds">
						{buttonText}
					</Link>
				)}
			</Card.Footer>
		</>
	);
}

interface PremiumPlanProps {
	readonly name: string;
	readonly img: string;
	readonly price: number;
	readonly perks: string[];
	readonly regular?: string[];
	readonly funny: string;
	readonly buttonText: string;
	readonly tier: number;
	readonly isCurrent: boolean;
	readonly isPopular?: boolean;
}

interface CardContentProps {
	readonly isPopular?: boolean;
	readonly isCurrent: boolean;
	readonly img: string;
	readonly name: string;
	readonly price: number;
	readonly perks: string[];
	readonly regular?: string[];
	readonly funny: string;
	readonly isExternal: boolean;
	readonly href: string;
	readonly buttonText: string;
}
