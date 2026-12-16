import { Chip } from "@heroui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import Fingerprint from "~icons/gravity-ui/fingerprint";
import Globe from "~icons/gravity-ui/globe";
import Person from "~icons/gravity-ui/person";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { AccentColorPicker } from "@/modules/profile/accent-color-picker.tsx";
import { ApiKeys } from "@/modules/profile/api-keys.tsx";
import { BackgroundManager } from "@/modules/profile/background-manager.tsx";
import { PremiumGuildManager } from "@/modules/profile/premium-guild-manager.tsx";
import { ProfileHeaderLayout, ProfileLayout } from "@/modules/profile/profile-page-skeleton.tsx";
import { PremiumTier, type User } from "@/modules/session/api-types.ts";
import { currentUserQueryOptions } from "@/modules/session/api.ts";
import { GreetingHeading } from "@/modules/session/greeting-heading.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";

export function ProfilePage() {
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());

	if (!user) {
		return <NotLoggedIn />;
	}

	const avatarUrl = userAvatar(user.id, user.avatar, { size: 256 });

	return (
		<ProfileLayout
			accentColor={<AccentColorPicker avatarUrl={avatarUrl} savedColor={user.accentColour} />}
			apiKeys={<ApiKeys />}
			background={<BackgroundManager user={user} />}
			header={<ProfileHeader avatarUrl={avatarUrl} user={user} />}
			premiumGuild={<PremiumGuildManager premium={user.premium} premiumGuild={user.premiumGuild} />}
		/>
	);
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
			heading={<GreetingHeading as="h1" className="text-center sm:text-start" user={user} />}
		/>
	);
}

function NotLoggedIn() {
	return (
		<div className="flex w-full flex-col gap-5 p-4">
			<p>You must be logged in to view your profile.</p>
		</div>
	);
}
