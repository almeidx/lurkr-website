import { Card, Chip } from "@heroui/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import Fingerprint from "~icons/gravity-ui/fingerprint";
import Globe from "~icons/gravity-ui/globe";
import Person from "~icons/gravity-ui/person";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { getCurrentUser, getUserGuilds, PremiumTier } from "@/lib/auth.ts";
import { pageHead } from "@/lib/head.ts";
import { requireSignIn } from "@/lib/protected-routes.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { greeting } from "@/utils/time-of-day.ts";
import { BackgroundManager } from "./-10-background-manager.tsx";
import { AccentColorPicker } from "./-20-accent-color-picker.tsx";
import { PremiumGuildManager } from "./-30-premium-guild-manager.tsx";
import { ApiKeys } from "./-40-api-keys.tsx";
import { getUserApiKeys } from "./-get-user-api-keys.ts";
import { getUserBackground } from "./-get-user-background.ts";
import { SectionError } from "./-section-error.tsx";

const getProfile = createServerFn().handler(async () => {
	const [userResult, backgroundResult, guildsResult, apiKeysResult] = await Promise.allSettled([
		getCurrentUser(),
		getUserBackground(),
		getUserGuilds({ data: { botIn: true, isAdmin: true } }),
		getUserApiKeys(),
	]);

	if (userResult.status === "rejected") {
		throw userResult.reason;
	}

	const user = userResult.value;
	if (!user) {
		return null;
	}

	if (guildsResult.status === "rejected") {
		console.error("Failed to fetch the user's guilds", guildsResult.reason);
	}

	if (apiKeysResult.status === "rejected") {
		console.error("Failed to fetch the user's API keys", apiKeysResult.reason);
	}

	return {
		apiKeys: apiKeysResult.status === "fulfilled" ? apiKeysResult.value : null,
		backgroundUrl: backgroundResult.status === "fulfilled" ? backgroundResult.value : null,
		greeting: greeting(user.globalName ?? user.username),
		guilds: guildsResult.status === "fulfilled" ? guildsResult.value : null,
		locale: user.locale ? new Intl.DisplayNames([user.locale], { type: "language" }).of(user.locale) : null,
		user,
	};
});

export const Route = createFileRoute("/profile/")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
	component: ProfilePage,
	// The sections save on their own and keep what they saved, so loader data kept for the next visit would be stale.
	gcTime: 0,
	head: () =>
		pageHead({
			description: "Manage your Lurkr profile settings and rank card customization.",
			title: "Profile",
		}),
	loader: async () => getProfile(),
});

function ProfilePage() {
	const profile = Route.useLoaderData();

	if (!profile) {
		return <NotLoggedIn />;
	}

	const { apiKeys, backgroundUrl, greeting, guilds, locale, user } = profile;
	const avatarUrl = userAvatar(user.id, user.avatar, { size: 256 });

	return (
		<div className="container mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
			<Card className="border border-white/10">
				<Card.Content className="p-4 sm:p-6">
					<div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
						<div className="shrink-0 overflow-hidden rounded-full">
							<ImageWithFallback
								alt={`${user.globalName ?? user.username}'s avatar`}
								className="size-24 rounded-full sm:size-28"
								height={112}
								src={avatarUrl}
								width={112}
							/>
						</div>

						<div className="flex flex-1 flex-col items-center gap-3 pb-1 sm:items-start">
							<div className="text-center sm:text-left">
								<h1 className="text-2xl leading-tight font-bold">{greeting}</h1>
								<p className="text-sm text-white/50">Manage your profile settings and rank card customization.</p>
							</div>

							<div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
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
										<span className="flex items-center gap-1.5">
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
							</div>
						</div>
					</div>
				</Card.Content>
			</Card>

			<Card className="border border-white/10">
				<Card.Content className="space-y-4 p-4 sm:p-6">
					<BackgroundManager initialUrl={backgroundUrl} />
				</Card.Content>
			</Card>

			<Card className="border border-white/10">
				<Card.Content className="space-y-4 p-4 sm:p-6">
					<AccentColorPicker avatarUrl={avatarUrl} initialColor={user.accentColour} />
				</Card.Content>
			</Card>

			<Card className="border border-white/10">
				<Card.Content className="space-y-4 p-4 sm:p-6">
					<PremiumGuildManager guilds={guilds} premium={user.premium} premiumGuild={user.premiumGuild} />
				</Card.Content>
			</Card>

			<Card className="border border-white/10">
				<Card.Content className="space-y-4 p-4 sm:p-6">
					{apiKeys ? (
						<ApiKeys guilds={guilds} initialKeys={apiKeys} />
					) : (
						<SectionError
							description="This does not affect your existing keys. Refresh the page to try again."
							title="Your API keys could not be loaded"
						/>
					)}
				</Card.Content>
			</Card>
		</div>
	);
}

function NotLoggedIn() {
	return (
		<div className="flex w-full flex-col gap-5 p-4">
			<p>You must be logged in to view your profile.</p>
		</div>
	);
}
