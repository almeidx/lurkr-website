import { Card, Chip, Skeleton } from "@heroui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import Fingerprint from "~icons/gravity-ui/fingerprint";
import Globe from "~icons/gravity-ui/globe";
import Person from "~icons/gravity-ui/person";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { AccentColorPicker, AccentColorPickerSkeleton } from "@/modules/profile/accent-color-picker.tsx";
import { ApiKeys, ApiKeysSkeleton } from "@/modules/profile/api-keys.tsx";
import { BackgroundManager, BackgroundManagerSkeleton } from "@/modules/profile/background-manager.tsx";
import { PremiumGuildManager, PremiumGuildManagerSkeleton } from "@/modules/profile/premium-guild-manager.tsx";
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

export function ProfilePageSkeleton() {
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

			<SectionCard>{background}</SectionCard>
			<SectionCard>{accentColor}</SectionCard>
			<SectionCard>{premiumGuild}</SectionCard>
			<SectionCard>{apiKeys}</SectionCard>
		</div>
	);
}

function SectionCard({ children }: { readonly children: ReactNode }) {
	return (
		<Card>
			<Card.Content className="space-y-4 p-4 sm:p-6">{children}</Card.Content>
		</Card>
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
			heading={<GreetingHeading as="h1" className="text-center sm:text-start" user={user} />}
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
