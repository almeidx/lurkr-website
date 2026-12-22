import type { ReactNode } from "react";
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
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-12 px-4 py-12 text-foreground">
			<header className="flex gap-8">
				<Greeting heading="h1" user={user}>
					<p className="text-base text-muted">
						Which server would like to configure today? Below you can find a list of all of your servers you are able to
						configure!
					</p>

					<p className="text-base text-muted">
						Either invite Lurkr to one of them, or select a server with Lurkr already in it!
					</p>
				</Greeting>
			</header>

			<div className="flex w-full flex-col items-center">{children}</div>
		</div>
	);
}
