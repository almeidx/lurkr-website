import type { ReactNode } from "react";
import { GuildSearchListSkeleton } from "@/components/guild-search-list.tsx";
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
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8 px-4 md:px-0">
				<Greeting avatarSize={112} heading="h1" user={user}>
					<p className="text-base text-muted">
						Which server would like to configure today? Below you can find a list of all of your servers you are able to
						configure!
					</p>

					<p className="text-base text-muted">
						Either invite Lurkr to one of them, or select a server with Lurkr already in it!
					</p>
				</Greeting>
			</header>

			{children}
		</div>
	);
}
