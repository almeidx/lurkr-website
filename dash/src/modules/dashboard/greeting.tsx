import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { User } from "@/modules/session/api-types.ts";
import { GreetingHeading } from "@/modules/session/greeting-heading.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";

/**
 * The user's avatar beside a greeting by the time of day, with `children` under the greeting. Without a `user` it is
 * the skeleton of both. The page gives the row that holds the two.
 */
export function Greeting({ children, heading, user }: GreetingProps) {
	return (
		<>
			{user ? (
				<ImageWithFallback
					alt="Your profile picture"
					className="hidden size-28 rounded-full md:block"
					height={112}
					src={userAvatar(user.id, user.avatar)}
					width={112}
				/>
			) : (
				<Skeleton className="hidden size-28 shrink-0 rounded-full md:block" />
			)}

			<div>
				{user ? (
					<GreetingHeading as={heading} className="mb-4" user={user} />
				) : (
					<Skeleton className="mb-4 h-8 w-72 max-w-full rounded-lg" />
				)}

				{children}
			</div>
		</>
	);
}

interface GreetingProps {
	readonly children: ReactNode;
	readonly heading: "h1" | "h2";
	readonly user?: User | undefined;
}
