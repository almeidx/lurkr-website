import { Skeleton } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createIsomorphicFn, createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import Cookies from "js-cookie";
import { type ReactNode, Suspense } from "react";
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
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { prefetch } from "@/lib/query-client.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { type FeaturedGuild, FeaturedGuilds } from "@/modules/home/featured-guilds.tsx";
import { Showcase } from "@/modules/home/showcase.tsx";
import { WrappedNotice } from "@/modules/home/wrapped-notice.tsx";
import { getActiveWrappedYear, WRAPPED_NOTICE_COOKIE } from "@/modules/home/wrapped.ts";
import { LoginFailureNotice } from "@/modules/session/login-failure-notice.tsx";
import { BOT_INVITE } from "@/shared-links.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { Time } from "@/utils/time.ts";

const FALLBACK_STATS = { guildCount: 31_000, memberCount: 14_000_000, messageCount: 580_000_000, uptime: 99.9 };

// The loader runs on the server for the first page and in the browser after it: both can read the cookie where they are
const getWrappedNoticeCookie = createIsomorphicFn()
	.server(() => getCookie(WRAPPED_NOTICE_COOKIE))
	.client(() => Cookies.get(WRAPPED_NOTICE_COOKIE));

function getWrappedNoticeYear() {
	const year = getActiveWrappedYear(new Date());

	return year === null || getWrappedNoticeCookie() === String(year) ? null : year;
}

const getHomepage = createServerFn().handler(async () => {
	const [stats, featured] = await Promise.allSettled([
		cachedPublicGet<StatsResponse>("stats", 6 * 60 * 60),
		cachedPublicGet<FeaturedGuild[]>("guilds/featured", 60 * 60),
	]);

	return {
		featured: featured.status === "fulfilled" ? featured.value : [],
		stats: stats.status === "fulfilled" ? stats.value : FALLBACK_STATS,
	};
});

/** The bot's numbers and the featured servers, from the public cache, with fallbacks for when it fails. */
function homepageQueryOptions() {
	return queryOptions({
		queryFn: async () => getHomepage(),
		queryKey: queryKeys.homepage(),
		staleTime: Time.Hours,
	});
}

export const Route = createFileRoute("/")({
	component: Homepage,
	loader: ({ context }) => {
		prefetch(context.queryClient, homepageQueryOptions());

		// Known before the page renders, so the notice doesn't push the page down by appearing later
		return { wrappedNoticeYear: getWrappedNoticeYear() };
	},
});

function Homepage() {
	const { wrappedNoticeYear } = Route.useLoaderData();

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
				<Showcase
					description="Seamlessly transition to Lurkr and never look back at unreasonable paywalls."
					imgSrc={importImg}
					index={0}
					title="Import & Never Lose Progress"
				>
					<CloudDownload className="size-9 text-showcase-sky" />
				</Showcase>

				<ShowcaseSeparator />

				<Showcase
					description="Manage, Track & Reward your member's activity with deep and extensive configurations."
					imgSrc={levelingImg}
					index={1}
					title="Ultimate Leveling System"
				>
					<TrendingUp className="size-9 text-accent" />
				</Showcase>

				<ShowcaseSeparator />

				<Showcase
					description="Take complete control of your style & make sure that even your rank card expresses you."
					imgSrc={rankCardsImg}
					index={2}
					title="Customizable Rank Cards"
				>
					<Brush className="size-9 text-showcase-lime" />
				</Showcase>

				<ShowcaseSeparator />

				<Showcase
					description="Incentivize activity with custom roles, permissions and other perks."
					imgSrc={roleRewardsImg}
					index={3}
					title="Endless Role Rewards"
				>
					<MilitaryTech className="size-9 text-showcase-yellow" />
				</Showcase>

				<ShowcaseSeparator />

				<Showcase
					description="Create global, channel & role multipliers to deeply customize leveling speed."
					imgSrc={multipliersImg}
					index={4}
					title="In-Depth Leveling Multipliers"
				>
					<Speed className="size-9 text-showcase-purple" />
				</Showcase>

				<ShowcaseSeparator />

				<Showcase
					description="We believe and focus in a fair premium model to unlock more configuration limits and not restrict standard features."
					imgSrc={premiumImg}
					index={5}
					title="Fair Pricing for All"
				>
					<AttachMoney className="size-9 text-showcase-green" />
				</Showcase>

				<ShowcaseSeparator />

				<StartLevelingButton />
			</div>
		</div>
	);
}

const STAT_LABELS = ["servers", "members", "uptime", "messages"] as const;

function Stats() {
	const {
		data: {
			stats: { guildCount, memberCount, messageCount, uptime },
		},
	} = useSuspenseQuery(homepageQueryOptions());

	return (
		<>
			<Stat label="servers">{formatNumber(guildCount, false)}</Stat>
			<Stat label="members">{formatNumber(memberCount, false)}</Stat>
			<Stat label="uptime">{formatNumber(uptime)}%</Stat>
			<Stat label="messages">{formatNumber(messageCount, false)}</Stat>
		</>
	);
}

function StatsSkeleton() {
	return STAT_LABELS.map((label) => (
		<Stat key={label} label={label}>
			<Skeleton className="h-8 w-16 rounded-lg xl:h-15 xl:w-40" />
		</Stat>
	));
}

function Stat({ children, label }: { readonly children: ReactNode; readonly label: (typeof STAT_LABELS)[number] }) {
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

interface StatsResponse {
	guildCount: number;
	memberCount: number;
	messageCount: number;
	uptime: number;
}
