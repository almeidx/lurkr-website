import { Button, Skeleton, Surface } from "@heroui/react";
import { buttonVariants, linkVariants, typographyVariants } from "@heroui/styles";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "@tanstack/react-router";
import clsx from "clsx";
import prettyMilliseconds from "pretty-ms";
import { lazy, type ReactNode, Suspense } from "react";
import { ErrorState } from "@/components/error-state.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import {
	giveNsfwConsent,
	invalidateLeaderboards,
	leaderboardDescription,
	leaderboardQueryOptions,
	leaderboardSearch,
	LeaderboardView,
} from "@/modules/leaderboard/api.ts";
import { LeaderboardTable, LeaderboardTableSkeleton } from "@/modules/leaderboard/leaderboard-table.tsx";
import { PageSelector } from "@/modules/leaderboard/page-selector.tsx";
import { SortableMultipliers, SortableRoleRewards } from "@/modules/leaderboard/rewards-and-multipliers.tsx";
import { SidebarSection, SidebarSectionSkeleton } from "@/modules/leaderboard/sidebar-section.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";
import { guildIcon } from "@/utils/discord-cdn.ts";

const MemberAdminActions = lazy(async () =>
	import("@/modules/leaderboard/member-admin-actions.tsx").then((mod) => ({ default: mod.MemberAdminActions })),
);

export function LeaderboardPage({ entry, page }: LeaderboardPageProps) {
	const { data, isPlaceholderData } = useQuery({
		...leaderboardQueryOptions(entry, page),
		placeholderData: keepPreviousData,
		// A page that failed to load is the route's error; a failed refetch keeps the page on screen
		throwOnError: (_error, query) => query.state.data === undefined,
	});

	// Only for a query the cache dropped: the loader fetched the first page shown, and another keeps the last one shown
	if (!data) {
		return <LeaderboardPageSkeleton />;
	}

	// The route's loader redirects a leaderboard that had moved when it ran. This one moved since: the query loaded
	// again on the page, as it does after a manager's change, which no loader sees
	if (data.view === LeaderboardView.Moved) {
		return <Navigate params={{ entry: data.vanity }} replace search={leaderboardSearch(page)} to="/levels/$entry" />;
	}

	if (data.view === LeaderboardView.SignInRequired) {
		return (
			<ErrorState
				description="You must be logged in to view this leaderboard."
				statusCode={401}
				title="Sign in required"
			>
				<SignInButton />
			</ErrorState>
		);
	}

	if (data.view === LeaderboardView.AccessDenied) {
		return (
			<ErrorState
				description="You must be a member of this server to view this leaderboard."
				statusCode={403}
				title="Access denied"
			>
				<BackToLeaderboards variant="primary" />
			</ErrorState>
		);
	}

	if (data.view === LeaderboardView.NsfwConsent) {
		return <NsfwConsentGate guildName={data.guildName} />;
	}

	const {
		guild,
		isManager,
		vanity,
		levels,
		multipliers,
		roleRewards,
		xpCurve,
		xpGainInterval,
		xpGlobalMultiplier,
		xpPerMessageMax,
		xpPerMessageMin,
	} = data.leaderboard;

	return (
		<LeaderboardLayout
			description={<p className="px-8 text-center md:px-0">{leaderboardDescription(guild.name)}</p>}
			heading={<h1 className="text-2xl font-bold md:text-3xl">{guild.name}</h1>}
			icon={
				<ImageWithFallback
					alt={`${guild.name} guild icon`}
					className="size-9 rounded-lg border"
					height={36}
					src={guildIcon(guild.id, guild.icon, { size: 64 })}
					width={36}
				/>
			}
			sidebar={
				<>
					<SortableRoleRewards roleRewards={roleRewards} />

					<SortableMultipliers globalMultiplier={xpGlobalMultiplier} multipliers={multipliers} />

					<SidebarSection title="How it works">
						<div className="space-y-2">
							<p>
								{xpPerMessageMin === xpPerMessageMax
									? `Every time you send a message you gain ${xpPerMessageMin} experience.`
									: `Every time you send a message you gain between ${xpPerMessageMin} and ${xpPerMessageMax} experience.`}
							</p>
							<p>
								To avoid spam, there is a cooldown of {prettyMilliseconds(xpGainInterval, { verbose: true })} per
								message sent.
							</p>
						</div>
					</SidebarSection>
				</>
			}
		>
			<div
				aria-busy={isPlaceholderData}
				className={clsx("space-y-4 transition-opacity", isPlaceholderData && "opacity-60")}
			>
				{/* Keyed by the server: a member on two leaderboards would keep an open dialog, and what was typed in it, from
				    one to the other, and save it to the wrong server */}
				<LeaderboardTable
					data={levels}
					key={guild.id}
					renderAdminActions={
						isManager
							? (member) => (
									<Suspense>
										<MemberAdminActions guildId={guild.id} member={member} xpCurve={xpCurve} />
									</Suspense>
								)
							: undefined
					}
				/>

				{levels.length === 0 ? (
					page > 2 ? (
						<p className="mb-4 text-center text-balance">
							There are no users in this page. Try going back to{" "}
							<Link
								className={linkVariants().base({ className: "underline" })}
								params={{ entry: vanity ?? guild.id }}
								to="/levels/$entry"
							>
								page 1
							</Link>
							?
						</p>
					) : page > 1 ? (
						<p className="mb-4 text-center text-balance">There are no users in this page. Try going back</p>
					) : (
						<p className="mb-4 text-center">There are no users with experience yet</p>
					)
				) : null}

				<PageSelector amount={levels.length} entry={entry} page={page} />
			</div>
		</LeaderboardLayout>
	);
}

export function LeaderboardPageSkeleton() {
	return (
		<LeaderboardLayout
			description={<Skeleton className="h-6 w-96 max-w-[calc(100%-4rem)] rounded-lg" />}
			heading={<Skeleton className="h-8 w-56 rounded-lg md:h-9" />}
			icon={<Skeleton className="size-9 rounded-lg" />}
			sidebar={
				<>
					<SidebarSectionSkeleton rows={3} />
					<SidebarSectionSkeleton rows={2} />
					<SidebarSectionSkeleton rows={2} />
				</>
			}
		>
			<LeaderboardTableSkeleton />
		</LeaderboardLayout>
	);
}

export function LeaderboardNotFound() {
	return (
		<ErrorState
			description="This server does not exist or does not have the leveling system enabled."
			statusCode={404}
			title="Leaderboard not found"
		>
			<BackToLeaderboards variant="primary" />
		</ErrorState>
	);
}

function LeaderboardLayout({ children, description, heading, icon, sidebar }: LeaderboardLayoutProps) {
	return (
		<div className="container mx-auto flex flex-col py-4 text-foreground">
			<header className="flex flex-col items-center justify-center gap-6">
				<div className="flex items-center gap-4">
					{icon}

					{heading}
				</div>

				{description}
			</header>

			<main className="mx-auto mt-8 grid w-full max-w-2xl grid-cols-1 gap-12 px-4 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_24rem]">
				{children}

				<div className="flex flex-col gap-5">{sidebar}</div>
			</main>
		</div>
	);
}

function NsfwConsentGate({ guildName }: { readonly guildName: string }) {
	const queryClient = useQueryClient();

	function confirmAdult() {
		giveNsfwConsent();
		void invalidateLeaderboards(queryClient);
	}

	return (
		<div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-8">
			<Surface className="w-full max-w-xl rounded-xl p-6 text-center">
				<h1 className={typographyVariants({ align: "center", type: "h3" }).base()}>Age-restricted leaderboard</h1>

				<p className="mt-3">
					{guildName} is flagged as an age-restricted (NSFW) server by Discord. You must be 18 or older to view its
					leaderboard.
				</p>

				<div className="mt-6 flex flex-wrap justify-center gap-3">
					<Button onPress={confirmAdult} variant="primary">
						I'm 18 or older
					</Button>

					<BackToLeaderboards variant="secondary" />
				</div>
			</Surface>
		</div>
	);
}

function BackToLeaderboards({ variant }: { readonly variant: "primary" | "secondary" }) {
	return (
		<Link className={buttonVariants({ variant })} to="/levels">
			Back to leaderboards
		</Link>
	);
}

interface LeaderboardPageProps {
	/** The guild's id or its vanity. */
	readonly entry: string;
	readonly page: number;
}

interface LeaderboardLayoutProps {
	readonly children: ReactNode;
	readonly description: ReactNode;
	readonly heading: ReactNode;
	readonly icon: ReactNode;
	readonly sidebar: ReactNode;
}
