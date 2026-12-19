import { Button, Surface } from "@heroui/react";
import { buttonVariants, linkVariants, typographyVariants } from "@heroui/styles";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "@tanstack/react-router";
import clsx from "clsx";
import prettyMilliseconds from "pretty-ms";
import { lazy, Suspense } from "react";
import { ErrorState } from "@/components/error-state.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { Level } from "@/modules/leaderboard/api-types.ts";
import { invalidateLeaderboards, leaderboardQueryOptions, LeaderboardView } from "@/modules/leaderboard/api.ts";
import { leaderboardDescription } from "@/modules/leaderboard/head.ts";
import { LeaderboardFrame, LeaderboardPageSkeleton } from "@/modules/leaderboard/leaderboard-page-skeleton.tsx";
import { LeaderboardTable } from "@/modules/leaderboard/leaderboard-table.tsx";
import { giveNsfwConsent } from "@/modules/leaderboard/nsfw-consent.ts";
import { PageSelector } from "@/modules/leaderboard/page-selector.tsx";
import { Podium } from "@/modules/leaderboard/podium.tsx";
import { SortableMultipliers, SortableRoleRewards } from "@/modules/leaderboard/rewards-and-multipliers.tsx";
import { leaderboardSearch } from "@/modules/leaderboard/search.ts";
import { SidebarSection } from "@/modules/leaderboard/sidebar-section.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";
import { guildIcon } from "@/utils/discord-cdn.ts";

const MemberAdminActions = lazy(async () =>
	import("@/modules/leaderboard/member-admin-actions.tsx").then((mod) => ({ default: mod.MemberAdminActions })),
);

const PODIUM_PLACES = 3;

export function LeaderboardPage({ entry, page }: LeaderboardPageProps) {
	const { data, isPlaceholderData } = useQuery({
		...leaderboardQueryOptions(entry, page),
		placeholderData: keepPreviousData,
		// A page that failed to load is the route's error; a failed refetch keeps the page on screen
		throwOnError: (_error, query) => query.state.data === undefined,
	});

	// Only for a query the cache dropped: the loader fetched the first page shown, and another keeps the last one shown
	if (!data) {
		return <LeaderboardPageSkeleton hasPodium={page === 1} />;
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

	const podium = levels.filter((member) => member.rank <= PODIUM_PLACES);
	const rest = levels.filter((member) => member.rank > PODIUM_PLACES);

	const renderAdminActions = isManager
		? (member: Level) => (
				<Suspense>
					<MemberAdminActions guildId={guild.id} member={member} xpCurve={xpCurve} />
				</Suspense>
			)
		: undefined;

	return (
		<LeaderboardFrame
			description={<p className="text-lg">{leaderboardDescription(guild.name)}</p>}
			heading={
				<h1 className={typographyVariants({ type: "h1" }).base({ className: "wrap-anywhere" })}>{guild.name}</h1>
			}
			icon={
				<ImageWithFallback
					alt={`${guild.name} guild icon`}
					className="size-20 shrink-0 rounded-3xl"
					height={80}
					src={guildIcon(guild.id, guild.icon)}
					width={80}
				/>
			}
			podium={
				podium.length > 0 ? (
					// Keyed for the same reason as the table
					<div className={clsx("transition-opacity", isPlaceholderData && "opacity-60")} key={guild.id}>
						<Podium members={podium} renderAdminActions={renderAdminActions} />
					</div>
				) : null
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
				className={clsx("min-w-0 space-y-4 transition-opacity", isPlaceholderData && "opacity-60")}
			>
				{/* Keyed by the server: a member on two leaderboards would keep an open dialog, and what was typed in it, from
				    one to the other, and save it to the wrong server */}
				{rest.length > 0 ? (
					<LeaderboardTable data={rest} key={guild.id} renderAdminActions={renderAdminActions} />
				) : null}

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
		</LeaderboardFrame>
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

function NsfwConsentGate({ guildName }: { readonly guildName: string }) {
	const queryClient = useQueryClient();

	function confirmAdult() {
		giveNsfwConsent();
		void invalidateLeaderboards(queryClient);
	}

	return (
		<main id="content" className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-8">
			<Surface className="w-full max-w-xl rounded-3xl p-8 text-center">
				<h1 className={typographyVariants({ align: "center", type: "h2" }).base()}>Age-restricted leaderboard</h1>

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
		</main>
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
