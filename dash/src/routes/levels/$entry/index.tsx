import { buttonVariants, linkVariants } from "@heroui/styles";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { isHTTPError } from "ky";
import prettyMilliseconds from "pretty-ms";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ErrorState } from "@/components/error-state.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { SidebarSection } from "@/components/leaderboard/SidebarSection.tsx";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { LeaderboardTable } from "@/routes/levels/$entry/-01-leaderboard-table.tsx";
import { isLeaderboardEntry } from "@/routes/levels/$entry/-leaderboard-entry.ts";
import {
	LEADERBOARD_ENTRIES_PER_PAGE,
	LEADERBOARD_MAX_PAGE,
	leaderboardPath,
	leaderboardSearch,
} from "@/routes/levels/$entry/-leaderboard-path.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import { PageSelector } from "@/routes/levels/$entry/-page-selector.tsx";
import { MAX_WINDOW_TITLE_LENGTH, NSFW_CONSENT_ACK, NSFW_CONSENT_COOKIE, PUBLIC_URL } from "@/utils/constants.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { ellipsis } from "@/utils/ellipsis.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";
import { LeaderboardNotFound } from "./-not-found.tsx";
import { NsfwConsentGate } from "./-nsfw-consent-gate.tsx";
import { SortableMultipliers } from "./-sortable-multipliers.tsx";
import { SortableRoleRewards } from "./-sortable-role-rewards.tsx";

const LeaderboardView = {
	AccessDenied: "AccessDenied",
	Leaderboard: "Leaderboard",
	Moved: "Moved",
	NsfwConsent: "NsfwConsent",
	SignInRequired: "SignInRequired",
} as const;

async function fetchLeaderboard(entry: string, page: number) {
	try {
		return await api.get(`levels/${entry}`, { searchParams: { page } }).json<GetLevelsResponse>();
	} catch (error) {
		if (isHTTPError(error)) {
			if (error.response.status === 401 || error.response.status === 403) {
				return error.response.status;
			}

			if (error.response.status === 404) {
				throw notFound();
			}
		}

		// Let the error boundary respond with a 5xx so crawlers retry instead of treating the page as gone.
		throw error;
	}
}

async function getLevelsMetadata(entry: string) {
	const key = process.env.LEVELS_METADATA_KEY;
	if (!key) {
		console.warn("Missing LEVELS_METADATA_KEY environment variable. Leaderboard metadata will not be available.");
		return null;
	}

	try {
		return await cachedPublicGet<LevelsGuildMetadataResponse>(`levels/${entry}/metadata`, 6 * 60 * 60, {
			"X-Internal-Key": key,
		});
	} catch (error) {
		// The page itself 404s for unknown guilds; for other failures the generic metadata is good enough.
		if (!isHTTPError(error) || error.response.status !== 404) {
			console.error("Failed to load leaderboard metadata", error);
		}

		return null;
	}
}

function describeLeaderboard(
	guild: LevelsGuildMetadataResponse | null,
	{ canonicalEntry, indexable, page }: { canonicalEntry: string; indexable: boolean; page: number },
) {
	const head = {
		canonical: leaderboardPath(canonicalEntry, page),
		description: "View the leveling leaderboard of a Discord server, including rewards and multipliers!",
		indexable,
		next: null as string | null,
		previous: null as string | null,
		title: "Leaderboard",
	};

	if (!guild) {
		return head;
	}

	const titleSuffix = " • Leaderboard";

	return {
		...head,
		description: `View the leveling leaderboard of ${guild.name}, including rewards and multipliers!`,
		next:
			page !== LEADERBOARD_MAX_PAGE && guild.approximateLevelsCount > page * LEADERBOARD_ENTRIES_PER_PAGE
				? leaderboardPath(canonicalEntry, page + 1)
				: null,
		previous: page === 1 ? null : leaderboardPath(canonicalEntry, page - 1),
		title: `${ellipsis(guild.name, MAX_WINDOW_TITLE_LENGTH - titleSuffix.length)}${titleSuffix}`,
	};
}

const getLeaderboard = createServerFn()
	.validator((data: { entry: string; page: number }) => ({ entry: data.entry, page: parsePage(data.page) }))
	.handler(async ({ data: { entry, page } }) => {
		if (!isLeaderboardEntry(entry)) {
			throw notFound();
		}

		const [leaderboard, metadata] = await Promise.all([fetchLeaderboard(entry, page), getLevelsMetadata(entry)]);

		if (typeof leaderboard === "number") {
			const head = describeLeaderboard(metadata, { canonicalEntry: entry, indexable: false, page });

			return leaderboard === 401
				? { head, view: LeaderboardView.SignInRequired }
				: { head, view: LeaderboardView.AccessDenied };
		}

		const { guild, vanity } = leaderboard;

		if (isSnowflake(entry) && vanity) {
			return { vanity, view: LeaderboardView.Moved };
		}

		const head = describeLeaderboard(metadata, { canonicalEntry: vanity ?? entry, indexable: !guild.nsfw, page });

		if (guild.nsfw && getCookie(NSFW_CONSENT_COOKIE) !== NSFW_CONSENT_ACK) {
			return { guildName: guild.name, head, view: LeaderboardView.NsfwConsent };
		}

		return { head, leaderboard, view: LeaderboardView.Leaderboard };
	});

// oxlint-disable-next-line sort-keys -- each option's types are inferred from the ones before it
export const Route = createFileRoute("/levels/$entry/")({
	validateSearch: (search: Record<string, unknown>) => leaderboardSearch(parsePage(search.page)),
	loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
	loader: async ({ deps, params }) => {
		const data = await getLeaderboard({ data: { entry: params.entry, page: deps.page } });

		if (data.view === LeaderboardView.Moved) {
			throw redirect({
				params: { entry: data.vanity },
				replace: true,
				search: leaderboardSearch(deps.page),
				to: "/levels/$entry",
			});
		}

		return data;
	},
	head: ({ loaderData, match }) => {
		if (!loaderData) {
			return match.status === "notFound"
				? pageHead({ description: "This leaderboard could not be found.", title: "Leaderboard Not Found" })
				: {};
		}

		const { canonical, description, indexable, next, previous, title } = loaderData.head;

		return {
			links: [
				{ href: new URL(canonical, PUBLIC_URL).href, rel: "canonical" },
				...(previous ? [{ href: new URL(previous, PUBLIC_URL).href, rel: "prev" }] : []),
				...(next ? [{ href: new URL(next, PUBLIC_URL).href, rel: "next" }] : []),
			],
			meta: [
				{ title: `${title} • Lurkr` },
				{ content: description, name: "description" },
				...(indexable ? [] : [{ content: "noindex", name: "robots" }]),
			],
		};
	},
	component: Leaderboard,
	notFoundComponent: LeaderboardNotFound,
});

function Leaderboard() {
	const data = Route.useLoaderData();
	const { entry } = Route.useParams();
	const { page = 1 } = Route.useSearch();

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
				<Link className={buttonVariants({ variant: "primary" })} to="/levels">
					Back to leaderboards
				</Link>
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
		xpGainInterval,
		xpGlobalMultiplier,
		xpPerMessageMax,
		xpPerMessageMin,
	} = data.leaderboard;

	return (
		<div className="container mx-auto flex flex-col py-4 text-foreground">
			<header className="flex flex-col items-center justify-center gap-6">
				<div className="flex items-center gap-4">
					<ImageWithFallback
						alt={`${guild.name} guild icon`}
						className="size-9 rounded-lg border"
						fallback={fallbackAvatarImg}
						height={36}
						src={guildIcon(guild.id, guild.icon, { size: 64 })}
						width={36}
					/>

					<h1 className="text-2xl font-bold md:text-3xl">{guild.name}</h1>
				</div>

				<p className="px-8 text-center md:px-0">
					View the leveling leaderboard of {guild.name}, including rewards and multipliers!
				</p>
			</header>

			<main className="mx-auto mt-8 grid w-full max-w-2xl grid-cols-1 gap-12 px-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_24rem]">
				<div className="space-y-4">
					<LeaderboardTable data={levels} guildId={guild.id} isManager={isManager} />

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

				<div className="flex flex-col gap-5">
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
				</div>
			</main>
		</div>
	);
}

function parsePage(rawPage: unknown) {
	const page = Number(rawPage);

	if (!Number.isInteger(page) || page < 1 || page > LEADERBOARD_MAX_PAGE) {
		return 1;
	}

	return page;
}

interface LevelsGuildMetadataResponse {
	readonly name: string;
	readonly approximateLevelsCount: number;
}
