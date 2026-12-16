import { Card, Chip, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import Fingerprint from "~icons/gravity-ui/fingerprint";
import Globe from "~icons/gravity-ui/globe";
import Person from "~icons/gravity-ui/person";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { greeting } from "@/lib/time-of-day.ts";
import { AccentColorPicker, AccentColorPickerSkeleton } from "@/modules/profile/accent-color-picker.tsx";
import { ApiKeys, ApiKeysSkeleton } from "@/modules/profile/api-keys.tsx";
import {
	userAdminGuildsQueryOptions,
	userApiKeysQueryOptions,
	userBackgroundQueryOptions,
} from "@/modules/profile/api.ts";
import { BackgroundManager, BackgroundManagerSkeleton } from "@/modules/profile/background-manager.tsx";
import { PremiumGuildManager, PremiumGuildManagerSkeleton } from "@/modules/profile/premium-guild-manager.tsx";
import { PremiumTier, type User } from "@/modules/session/api.ts";
import { requireSignIn } from "@/modules/session/protected-routes.ts";
import { currentUserQueryOptions } from "@/modules/session/queries.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";

export const Route = createFileRoute("/profile/")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
	component: ProfilePage,
	head: () =>
		pageHead({
			description: "Manage your Lurkr profile settings and rank card customization.",
			title: "Profile",
		}),
	loader: ({ context }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		// A user already known to be blacklisted sees the notice from the user object, and the API would only refuse
		// the background request
		if (!context.queryClient.getQueryData(currentUserQueryOptions().queryKey)?.backgroundBlacklistedUntil) {
			prefetch(context.queryClient, userBackgroundQueryOptions());
		}
		prefetch(context.queryClient, userAdminGuildsQueryOptions());
		prefetch(context.queryClient, userApiKeysQueryOptions());
	},
	pendingComponent: ProfilePending,
});

function ProfilePage() {
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());

	if (!user) {
		return <NotLoggedIn />;
	}

	const avatarUrl = userAvatar(user.id, user.avatar, { size: 256 });

	return (
		<ProfileLayout
			accentColor={<AccentColorPicker avatarUrl={avatarUrl} savedColor={user.accentColour} />}
			apiKeys={<ApiKeys />}
			background={<BackgroundManager blacklistedUntil={user.backgroundBlacklistedUntil} />}
			header={<ProfileHeader avatarUrl={avatarUrl} user={user} />}
			premiumGuild={<PremiumGuildManager premium={user.premium} premiumGuild={user.premiumGuild} />}
		/>
	);
}

function ProfilePending() {
	return (
		<ProfileLayout
			accentColor={<AccentColorPickerSkeleton />}
			apiKeys={<ApiKeysSkeleton />}
			background={<BackgroundManagerSkeleton />}
			header={<ProfileHeaderSkeleton />}
			premiumGuild={<PremiumGuildManagerSkeleton />}
		/>
	);
}

function ProfileLayout({ accentColor, apiKeys, background, header, premiumGuild }: ProfileLayoutProps) {
	return (
		<div className="container mx-auto w-full max-w-4xl space-y-6 px-4 py-8 text-foreground">
			<Card>
				<Card.Content className="p-4 sm:p-6">{header}</Card.Content>
			</Card>

			<Card>
				<Card.Content className="space-y-4 p-4 sm:p-6">{background}</Card.Content>
			</Card>

			<Card>
				<Card.Content className="space-y-4 p-4 sm:p-6">{accentColor}</Card.Content>
			</Card>

			<Card>
				<Card.Content className="space-y-4 p-4 sm:p-6">{premiumGuild}</Card.Content>
			</Card>

			<Card>
				<Card.Content className="space-y-4 p-4 sm:p-6">{apiKeys}</Card.Content>
			</Card>
		</div>
	);
}

interface ProfileLayoutProps {
	readonly accentColor: ReactNode;
	readonly apiKeys: ReactNode;
	readonly background: ReactNode;
	readonly header: ReactNode;
	readonly premiumGuild: ReactNode;
}

function ProfileHeader({ avatarUrl, user }: { readonly avatarUrl: string | null; readonly user: User }) {
	const locale = user.locale ? new Intl.DisplayNames([user.locale], { type: "language" }).of(user.locale) : null;

	return (
		<ProfileHeaderLayout
			avatar={
				<div className="shrink-0 overflow-hidden rounded-full">
					<ImageWithFallback
						alt={`${user.globalName ?? user.username}'s avatar`}
						className="size-24 rounded-full sm:size-28"
						height={112}
						src={avatarUrl}
						width={112}
					/>
				</div>
			}
			chips={
				<>
					<Chip size="sm" variant="soft">
						<span className="flex items-center gap-1.5">
							<Person className="size-3.5" />@{user.username}
							{user.discriminator !== "0" && `#${user.discriminator}`}
						</span>
					</Chip>

					<Chip className="font-mono" size="sm" variant="soft">
						<span className="flex items-center gap-1.5">
							<Fingerprint className="size-3.5" />
							{user.id}
						</span>
					</Chip>

					{locale && (
						<Chip size="sm" variant="soft">
							{/* The server's and the browser's language names can differ: the server's stays */}
							<span className="flex items-center gap-1.5" suppressHydrationWarning>
								<Globe className="size-3.5" />
								{locale}
							</span>
						</Chip>
					)}

					{user.premium !== PremiumTier.None && (
						<Chip className="bg-gradient-lurkr font-semibold text-black" size="sm">
							{user.premium}
						</Chip>
					)}
				</>
			}
			heading={
				// The server greets by the time where Cloudflare places the user, the browser by its own clock: the server's
				// greeting stays when the two disagree
				<h1
					className={typographyVariants({ type: "h3" }).base({ className: "text-center sm:text-start" })}
					suppressHydrationWarning
				>
					{greeting(user.globalName ?? user.username)}
				</h1>
			}
		/>
	);
}

function ProfileHeaderSkeleton() {
	return (
		<ProfileHeaderLayout
			avatar={<Skeleton className="size-24 shrink-0 rounded-full sm:size-28" />}
			chips={
				<>
					<Skeleton className="h-6 w-28 rounded-full" />
					<Skeleton className="h-6 w-44 rounded-full" />
					<Skeleton className="h-6 w-20 rounded-full" />
				</>
			}
			heading={<Skeleton className="mx-auto h-8 w-64 max-w-full rounded-lg sm:mx-0" />}
		/>
	);
}

function ProfileHeaderLayout({ avatar, chips, heading }: ProfileHeaderLayoutProps) {
	return (
		<div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
			{avatar}

			<div className="flex flex-1 flex-col items-center gap-3 pb-1 sm:items-start">
				<div className="text-center sm:text-left">
					{heading}
					<p className="text-sm text-muted">Manage your profile settings and rank card customization.</p>
				</div>

				<div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">{chips}</div>
			</div>
		</div>
	);
}

interface ProfileHeaderLayoutProps {
	readonly avatar: ReactNode;
	readonly chips: ReactNode;
	readonly heading: ReactNode;
}

function NotLoggedIn() {
	return (
		<div className="flex w-full flex-col gap-5 p-4">
			<p>You must be logged in to view your profile.</p>
		</div>
	);
}
