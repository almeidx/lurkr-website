import { Skeleton } from "@heroui/react";
import { buttonVariants, typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import Discord from "~icons/simple-icons/discord";
import { CutHeading, CutText } from "@/components/cut-text.tsx";
import { ExternalLink } from "@/components/external-link.tsx";
import { BOT_INVITE } from "@/lib/shared-links.ts";
import type { StatsResponse } from "@/modules/home/api-types.ts";
import { homepageQueryOptions } from "@/modules/home/api.ts";
import { FeaturedGuilds } from "@/modules/home/featured-guilds.tsx";
import { Chores, Features } from "@/modules/home/features.tsx";
import { HeroPieces } from "@/modules/home/hero-pieces.tsx";
import { WrappedNotice } from "@/modules/home/wrapped-notice.tsx";
import { LoginFailureNotice } from "@/modules/session/login-failure-notice.tsx";
import { formatNumber } from "@/utils/format-number.ts";

const STATS: readonly { readonly label: string; value(stats: StatsResponse): string }[] = [
	{ label: "servers", value: (stats) => formatNumber(stats.guildCount, false) },
	{ label: "members", value: (stats) => formatNumber(stats.memberCount, false) },
	{ label: "messages", value: (stats) => formatNumber(stats.messageCount) },
	{ label: "uptime", value: (stats) => `${formatNumber(stats.uptime)}%` },
];

const CALL_TO_ACTION_CLASS_NAME = "h-13 gap-2.5 px-6.5 text-lg font-extrabold md:h-13";

interface HomePageProps {
	/** The year to announce `/wrapped` for, or `null` for no notice. */
	readonly wrappedNoticeYear: number | null;
}

const secondaryLinkClassName = buttonVariants({
	className: `${CALL_TO_ACTION_CLASS_NAME} bg-paper text-navy hover:bg-white`,
	variant: "secondary",
});

export function HomePage({ wrappedNoticeYear }: HomePageProps) {
	return (
		<main id="content" className="flex flex-col">
			<LoginFailureNotice />

			{wrappedNoticeYear === null ? null : <WrappedNotice year={wrappedNoticeYear} />}

			<section className="container mx-auto grid items-center gap-6 overflow-x-clip px-4 pt-8 pb-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
				<div className="flex flex-col items-start gap-6">
					<CutHeading as="h1" size={1}>
						Level up your server. Finally, for free.
					</CutHeading>
					<p className="max-w-[46ch] text-xl leading-snug font-medium">
						Lurkr turns Discord messages into XP, levels and roles. Every feature is free, on every server.
					</p>
					<div className="flex flex-wrap gap-3">
						<StartLevelingButton />
						<Link className={secondaryLinkClassName} to="/guilds">
							Open the dashboard
						</Link>
					</div>
				</div>

				<HeroPieces />
			</section>

			<section className="panel">
				<div className="container mx-auto flex flex-col gap-11 px-4 py-14">
					<dl className="grid grid-cols-2 gap-5 lg:grid-cols-4">
						<Suspense fallback={<StatsSkeleton />}>
							<Stats />
						</Suspense>
					</dl>

					<Suspense fallback={<FeaturedGuildsSkeleton />}>
						<Featured />
					</Suspense>
				</div>
			</section>

			<Features />
			<Chores />

			<section className="bg-coral text-navy [--cut-depth:var(--navy)] [--focus:var(--navy)]">
				<div className="container mx-auto flex flex-col items-start gap-6 px-4 py-20 lg:py-28">
					<CutHeading as="h2" size={2}>
						Every feature is free
					</CutHeading>
					<p className="max-w-[46ch] text-xl leading-snug font-medium">
						The paid plans only raise limits and pay for the hosting. Most servers never need one.
					</p>
					<div className="flex flex-wrap gap-3">
						<StartLevelingButton className="bg-navy text-white hover:bg-navy/90" />
						<Link className={secondaryLinkClassName} to="/premium">
							Compare the plans
						</Link>
					</div>
				</div>
			</section>
		</main>
	);
}

function StartLevelingButton({ className = "" }: { readonly className?: string }) {
	return (
		<ExternalLink
			className={buttonVariants({ className: `${CALL_TO_ACTION_CLASS_NAME} ${className}`, variant: "primary" })}
			href={BOT_INVITE}
		>
			<Discord aria-hidden className="size-5.5 sm:size-5.5" />
			Start leveling
		</ExternalLink>
	);
}

function Stats() {
	const {
		data: { stats },
	} = useSuspenseQuery(homepageQueryOptions());

	return STATS.map(({ label, value }) => (
		<Stat key={label} label={label}>
			<CutText>{value(stats)}</CutText>
		</Stat>
	));
}

function StatsSkeleton() {
	return STATS.map(({ label }) => (
		<Stat key={label} label={label}>
			<Skeleton className="my-[0.045em] h-[0.92em] w-[2.2em] rounded-2xl bg-white/10" />
		</Stat>
	));
}

function Stat({ children, label }: { readonly children: ReactNode; readonly label: string }) {
	return (
		<div className="flex flex-col-reverse items-start">
			<dt className="text-lg">{label}</dt>
			<dd className="cut-1">{children}</dd>
		</div>
	);
}

function Featured() {
	const {
		data: { featured },
	} = useSuspenseQuery(homepageQueryOptions());

	return featured.length ? (
		<FeaturedSection>
			<FeaturedGuilds guilds={featured} />
		</FeaturedSection>
	) : null;
}

const SKELETON_FEATURED_GUILDS = 18;

function FeaturedGuildsSkeleton() {
	return (
		<FeaturedSection>
			<div className="flex flex-wrap gap-2.5">
				{Array.from({ length: SKELETON_FEATURED_GUILDS }, (_, guild) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-12 w-52 rounded-2xl bg-white/10" key={guild} />
				))}
			</div>
		</FeaturedSection>
	);
}

function FeaturedSection({ children }: { readonly children: ReactNode }) {
	return (
		<div className="flex flex-col gap-4">
			<h2 className={typographyVariants({ type: "h3" }).base()}>Already on these servers</h2>
			{children}
		</div>
	);
}
