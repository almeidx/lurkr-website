import { Skeleton } from "@heroui/react";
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
		<main id="content" className="container mx-auto flex flex-col gap-4 px-4 py-12 text-foreground">
			<div className="mb-4">{header}</div>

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
		</main>
	);
}

function SectionCard({ children }: { readonly children: ReactNode }) {
	return (
		<section className="section">
			<div className="section__body">{children}</div>
		</section>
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
			heading={<Skeleton className="h-10 w-64 max-w-full rounded-lg" />}
		/>
	);
}

export function ProfileHeaderFrame({ avatar, chips, heading }: ProfileHeaderFrameProps) {
	return (
		<div className="flex items-center gap-6 max-sm:flex-col max-sm:items-start">
			{avatar}

			<div className="flex flex-1 flex-col items-start gap-3">
				<div>
					{heading}
					<p className="text-lg">Manage your profile settings and rank card customization.</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">{chips}</div>
			</div>
		</div>
	);
}

interface ProfileHeaderFrameProps {
	readonly avatar: ReactNode;
	readonly chips: ReactNode;
	readonly heading: ReactNode;
}
