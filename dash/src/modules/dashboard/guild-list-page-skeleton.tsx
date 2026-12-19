import type { ReactNode } from "react";
import { CutHeading } from "@/components/cut-text.tsx";
import { GuildSearchListSkeleton } from "@/components/guild-search-list-skeleton.tsx";
import { Greeting } from "@/modules/dashboard/greeting.tsx";
import type { User } from "@/modules/session/api-types.ts";

export function GuildListPageSkeleton() {
	return (
		<GuildListFrame>
			<GuildSearchListSkeleton />
		</GuildListFrame>
	);
}

export function GuildListFrame({ children, user }: { readonly children: ReactNode; readonly user?: User | undefined }) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-8 px-4 py-12 text-foreground">
			<CutHeading as="h1" size={1}>
				Dashboards
			</CutHeading>

			<header className="flex items-center gap-6">
				<Greeting heading="h2" user={user}>
					<p className="max-w-[60ch] text-lg">
						Which server would you like to configure today? Select one that has Lurkr, or add Lurkr to another.
					</p>
				</Greeting>
			</header>

			{children}
		</main>
	);
}
