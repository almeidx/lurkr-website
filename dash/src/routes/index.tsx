import { buttonVariants } from "@heroui/styles";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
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
import { ExternalLink } from "@/components/ExternalLink.tsx";
import { Showcase } from "@/components/Showcase.tsx";
import { WrappedNotice } from "@/components/wrapped-notice.tsx";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { type FeaturedGuild, FeaturedGuilds } from "@/routes/-featured-guilds.tsx";
import { LoginFailureNotice } from "@/routes/-login-failure-notice.tsx";
import { BOT_INVITE } from "@/shared-links.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { Time } from "@/utils/time.ts";
import { getActiveWrappedYear, WRAPPED_NOTICE_COOKIE } from "@/utils/wrapped.ts";

const FALLBACK_STATS = { guildCount: 31_000, memberCount: 14_000_000, messageCount: 580_000_000, uptime: 99.9 };

function getWrappedNoticeYear() {
	const year = getActiveWrappedYear(new Date());

	return year === null || getCookie(WRAPPED_NOTICE_COOKIE) === String(year) ? null : year;
}

const getHomepage = createServerFn().handler(async () => {
	const [stats, featured] = await Promise.allSettled([
		cachedPublicGet<StatsResponse>("stats", 6 * 60 * 60),
		cachedPublicGet<FeaturedGuild[]>("guilds/featured", 60 * 60),
	]);

	return {
		featured: featured.status === "fulfilled" ? featured.value : [],
		stats: stats.status === "fulfilled" ? stats.value : FALLBACK_STATS,
		wrappedNoticeYear: getWrappedNoticeYear(),
	};
});

export const Route = createFileRoute("/")({
	component: Homepage,
	loader: async () => getHomepage(),
	staleTime: Time.Hours,
});

function Homepage() {
	const {
		stats: { guildCount, memberCount, messageCount, uptime },
		featured,
		wrappedNoticeYear,
	} = Route.useLoaderData();

	const half = Math.ceil(featured.length / 2);
	const featured1 = featured.slice(0, half);
	const featured2 = featured.slice(half);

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
					<div className="flex flex-col xl:flex-row xl:gap-5">
						<span className="text-2xl font-extrabold text-shadow-regular xl:text-6xl">
							{formatNumber(guildCount, false)}
						</span>
						<p className="text-xs text-muted xl:place-self-end xl:text-base">servers</p>
					</div>
					<div className="flex flex-col xl:flex-row xl:gap-5">
						<span className="text-2xl font-extrabold text-shadow-regular xl:text-6xl">
							{formatNumber(memberCount, false)}
						</span>
						<p className="text-xs text-muted xl:place-self-end xl:text-base">members</p>
					</div>
					<div className="flex flex-col xl:flex-row xl:gap-5">
						<span className="text-2xl font-extrabold text-shadow-regular xl:text-6xl">{formatNumber(uptime)}%</span>
						<p className="text-xs text-muted xl:place-self-end xl:text-base">uptime</p>
					</div>
					<div className="flex flex-col xl:flex-row xl:gap-5">
						<span className="text-2xl font-extrabold text-shadow-regular xl:text-6xl">
							{formatNumber(messageCount, false)}
						</span>
						<p className="text-xs text-muted xl:place-self-end xl:text-base">messages</p>
					</div>
				</div>
			</div>

			{featured.length ? (
				<>
					<p className="mx-4 text-center text-3xl font-bold text-shadow-regular md:mx-0 xl:text-4xl xl:whitespace-nowrap">
						Trusted by Discord Servers <span className="italic">you</span> know!
					</p>

					<div className="container flex flex-col gap-y-4">
						{featured.length > 8 ? (
							<>
								<FeaturedGuilds guilds={featured1} speed={40} />
								<FeaturedGuilds direction="right" guilds={featured2} speed={30} />
							</>
						) : (
							<FeaturedGuilds guilds={featured} speed={40} />
						)}
					</div>
				</>
			) : null}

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
