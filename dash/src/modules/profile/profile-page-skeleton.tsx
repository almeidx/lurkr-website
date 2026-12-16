import { Card, Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { AccentColorPickerSkeleton } from "@/modules/profile/accent-color-picker-skeleton.tsx";
import { ApiKeysSkeleton } from "@/modules/profile/api-keys-skeleton.tsx";
import { BackgroundManagerSkeleton } from "@/modules/profile/background-manager-skeleton.tsx";
import { PremiumGuildManagerSkeleton } from "@/modules/profile/premium-guild-manager-skeleton.tsx";

export function ProfilePageSkeleton() {
	return (
		<ProfileFrame
			accentColor={<AccentColorPickerSkeleton />}
			apiKeys={<ApiKeysSkeleton />}
			background={<BackgroundManagerSkeleton />}
			header={<ProfileHeaderSkeleton />}
			premiumGuild={<PremiumGuildManagerSkeleton />}
		/>
	);
}

export function ProfileFrame({ accentColor, apiKeys, background, header, premiumGuild }: ProfileFrameProps) {
	return (
		<div className="container mx-auto w-full max-w-4xl space-y-6 px-4 py-8 text-foreground">
			<Card>
				<Card.Content className="p-4 sm:p-6">{header}</Card.Content>
			</Card>

			<SectionCard>
				<div className="space-y-4">{background}</div>
			</SectionCard>
			<SectionCard>
				<div className="space-y-4">{accentColor}</div>
			</SectionCard>
			<SectionCard>
				<div className="space-y-4">{premiumGuild}</div>
			</SectionCard>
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

interface ProfileFrameProps {
	readonly accentColor: ReactNode;
	readonly apiKeys: ReactNode;
	readonly background: ReactNode;
	readonly header: ReactNode;
	readonly premiumGuild: ReactNode;
}

function ProfileHeaderSkeleton() {
	return (
		<ProfileHeaderFrame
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

export function ProfileHeaderFrame({ avatar, chips, heading }: ProfileHeaderFrameProps) {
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

interface ProfileHeaderFrameProps {
	readonly avatar: ReactNode;
	readonly chips: ReactNode;
	readonly heading: ReactNode;
}
