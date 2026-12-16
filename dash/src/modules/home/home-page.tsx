import { Skeleton } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode, Suspense } from "react";
import AttachMoney from "~icons/material-symbols/attach-money";
import Brush from "~icons/material-symbols/brush";
import CloudDownload from "~icons/material-symbols/cloud-download";
import MilitaryTech from "~icons/material-symbols/military-tech";
import Launch from "~icons/material-symbols/open-in-new";
import Speed from "~icons/material-symbols/speed";
import TrendingUp from "~icons/material-symbols/trending-up";
import logoImg from "@/assets/logo.webp";
import importImg from "@/assets/showcases/import.webp";
import levelingImg from "@/assets/showcases/leveling.webp";
import multipliersImg from "@/assets/showcases/multipliers.webp";
import premiumImg from "@/assets/showcases/premium.webp";
import rankCardsImg from "@/assets/showcases/rank-cards.webp";
import roleRewardsImg from "@/assets/showcases/role-rewards.webp";
import { ExternalLink } from "@/components/external-link.tsx";
import { BOT_INVITE } from "@/lib/shared-links.ts";
import type { StatsResponse } from "@/modules/home/api-types.ts";
import { homepageQueryOptions } from "@/modules/home/api.ts";
import { FeaturedGuilds } from "@/modules/home/featured-guilds.tsx";
import { Showcase } from "@/modules/home/showcase.tsx";
import { WrappedNotice } from "@/modules/home/wrapped-notice.tsx";
import { LoginFailureNotice } from "@/modules/session/login-failure-notice.tsx";
import { formatNumber } from "@/utils/format-number.ts";

const SHOWCASES = [
	{
		description: "Seamlessly transition to Lurkr and never look back at unreasonable paywalls.",
		icon: <CloudDownload className="size-9 text-showcase-sky" />,
		imgSrc: importImg,
		title: "Import & Never Lose Progress",
	},
	{
		description: "Manage, Track & Reward your member's activity with deep and extensive configurations.",
		icon: <TrendingUp className="size-9 text-accent" />,
		imgSrc: levelingImg,
		title: "Ultimate Leveling System",
	},
	{
		description: "Take complete control of your style & make sure that even your rank card expresses you.",
		icon: <Brush className="size-9 text-showcase-lime" />,
		imgSrc: rankCardsImg,
		title: "Customizable Rank Cards",
	},
	{
		description: "Incentivize activity with custom roles, permissions and other perks.",
		icon: <MilitaryTech className="size-9 text-showcase-yellow" />,
		imgSrc: roleRewardsImg,
		title: "Endless Role Rewards",
	},
	{
		description: "Create global, channel & role multipliers to deeply customize leveling speed.",
		icon: <Speed className="size-9 text-showcase-purple" />,
		imgSrc: multipliersImg,
		title: "In-Depth Leveling Multipliers",
	},
	{
		description:
			"We believe and focus in a fair premium model to unlock more configuration limits and not restrict standard features.",
		icon: <AttachMoney className="size-9 text-showcase-green" />,
		imgSrc: premiumImg,
		title: "Fair Pricing for All",
	},
];

const STATS: readonly { readonly label: string; value(stats: StatsResponse): string }[] = [
	{ label: "servers", value: (stats) => formatNumber(stats.guildCount, false) },
	{ label: "members", value: (stats) => formatNumber(stats.memberCount, false) },
	{ label: "uptime", value: (stats) => `${formatNumber(stats.uptime)}%` },
	{ label: "messages", value: (stats) => formatNumber(stats.messageCount, false) },
];

interface HomePageProps {
	/** The year to announce `/wrapped` for, or `null` for no notice. */
	readonly wrappedNoticeYear: number | null;
}

export function HomePage({ wrappedNoticeYear }: HomePageProps) {
	return (
		<div className="mb-8 flex flex-col items-center gap-10 py-4 text-foreground">
			<LoginFailureNotice />

			{wrappedNoticeYear === null ? null : <WrappedNotice year={wrappedNoticeYear} />}

			<div className="flex flex-col items-center gap-4 xl:gap-0">
				{/* The first line is the longer one: the margin puts the logo's artwork back over the centre of the buttons */}
				<div className="flex flex-col items-center gap-4 xl:mr-22 xl:flex-row">
					<p className="text-3xl font-bold text-shadow-regular xl:text-4xl xl:whitespace-nowrap">
						Level Up your Server.
					</p>
					<img
						alt="Lurkr logo"
						className="hidden aspect-square size-72 xl:block"
						height={288}
						src={logoImg}
						width={288}
					/>
					<p className="text-3xl font-bold text-shadow-regular xl:text-4xl xl:whitespace-nowrap">Finally, for Free.</p>
				</div>

				<div className="flex gap-5">
					<StartLevelingButton />

					<Link
						className={buttonVariants({
							className: "hidden h-auto w-72 gap-5 border-border-tertiary px-3 py-2 text-3xl font-bold xl:flex",
							variant: "outline",
						})}
						to="/guilds"
					>
						Dashboard
						{/* HeroUI sizes and offsets the icons of a button for its own text size */}
						<Launch aria-hidden className="m-0 size-[1em]" />
					</Link>
				</div>
			</div>

			<div className="flex w-full items-center justify-center border-t border-b border-border-tertiary">
				<div className="grid w-full max-w-xl grid-cols-4 place-items-center px-4 py-2 md:px-8 xl:max-w-7xl xl:py-6">
					<Suspense fallback={<StatsSkeleton />}>
						<Stats />
					</Suspense>
				</div>
			</div>

			<Suspense fallback={<FeaturedGuildsSkeleton />}>
				<Featured />
			</Suspense>

			<div className="flex max-w-full flex-col items-center gap-2 px-6 text-center text-balance">
				{SHOWCASES.map(({ description, icon, imgSrc, title }, index) => (
					<Fragment key={title}>
						<Showcase description={description} imgSrc={imgSrc} index={index} title={title}>
							{icon}
						</Showcase>

						<ShowcaseSeparator />
					</Fragment>
				))}

				<StartLevelingButton />
			</div>
		</div>
	);
}

function Stats() {
	const {
		data: { stats },
	} = useSuspenseQuery(homepageQueryOptions());

	return STATS.map(({ label, value }) => (
		<Stat key={label} label={label}>
			{value(stats)}
		</Stat>
	));
}

function StatsSkeleton() {
	return STATS.map(({ label }) => (
		<Stat key={label} label={label}>
			<Skeleton className="h-8 w-16 rounded-lg xl:h-15 xl:w-40" />
		</Stat>
	));
}

function Stat({ children, label }: { readonly children: ReactNode; readonly label: string }) {
	return (
		<div className="flex flex-col xl:flex-row xl:gap-5">
			<div className="text-2xl font-extrabold text-shadow-regular xl:text-6xl">{children}</div>
			<p className="text-xs text-muted xl:place-self-end xl:text-base">{label}</p>
		</div>
	);
}

function Featured() {
	const {
		data: { featured },
	} = useSuspenseQuery(homepageQueryOptions());

	if (!featured.length) {
		return null;
	}

	const half = Math.ceil(featured.length / 2);

	return (
		<FeaturedSection>
			{featured.length > 8 ? (
				<>
					<FeaturedGuilds guilds={featured.slice(0, half)} speed={40} />
					<FeaturedGuilds direction="right" guilds={featured.slice(half)} speed={30} />
				</>
			) : (
				<FeaturedGuilds guilds={featured} speed={40} />
			)}
		</FeaturedSection>
	);
}

const SKELETON_FEATURED_ROWS = 2;
const SKELETON_FEATURED_GUILDS = 6;

function FeaturedGuildsSkeleton() {
	return (
		<FeaturedSection>
			{Array.from({ length: SKELETON_FEATURED_ROWS }, (_, row) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<div className="flex justify-center gap-4 overflow-hidden" key={row}>
					{Array.from({ length: SKELETON_FEATURED_GUILDS }, (_, guild) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<Skeleton className="h-18 w-64 shrink-0 rounded-lg md:h-20 md:w-80" key={guild} />
					))}
				</div>
			))}
		</FeaturedSection>
	);
}

function FeaturedSection({ children }: { readonly children: ReactNode }) {
	return (
		<>
			<p className="mx-4 text-center text-3xl font-bold text-shadow-regular md:mx-0 xl:text-4xl xl:whitespace-nowrap">
				Trusted by Discord Servers <span className="italic">you</span> know!
			</p>

			<div className="container flex flex-col gap-y-4">{children}</div>
		</>
	);
}

function StartLevelingButton() {
	return (
		<ExternalLink
			className={buttonVariants({
				className: "group h-auto w-72 max-w-full p-px text-3xl font-bold",
				variant: "primary",
			})}
			href={BOT_INVITE}
		>
			<div className="absolute inset-0 rounded-[inherit] bg-linear-(--lurkr-gradient) transition-all group-hover:bg-clip-padding group-hover:p-px" />

			<div className="relative flex w-full justify-center rounded-[inherit] px-4 py-2 transition-colors group-hover:bg-background">
				<span className="text-background transition-colors group-hover:bg-linear-(--lurkr-gradient) group-hover:bg-clip-text group-hover:text-transparent">
					Start Leveling
				</span>
			</div>
		</ExternalLink>
	);
}

function ShowcaseSeparator() {
	return (
		<div className="flex w-full items-center justify-center gap-3 py-8">
			<div className="h-px w-16 bg-linear-to-r from-transparent to-border-secondary" />
			<div className="size-2 rounded-full bg-linear-(--lurkr-gradient)" />
			<div className="h-px w-16 bg-linear-to-l from-transparent to-border-secondary" />
		</div>
	);
}
