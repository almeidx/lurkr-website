import { typographyVariants } from "@heroui/styles";
import { greeting } from "@/lib/time-of-day.ts";
import type { User } from "@/modules/session/api-types.ts";

/** Greets the signed-in user by the time of day, as the heading of a page of theirs. */
export function GreetingHeading({ as: Heading, className, user }: GreetingHeadingProps) {
	return (
		// The server greets by the time where Cloudflare places the user, the browser by its own clock: the server's
		// greeting stays when the two disagree
		<Heading className={typographyVariants({ type: "h1" }).base({ className })} suppressHydrationWarning>
			{greeting(user.globalName ?? user.username)}
		</Heading>
	);
}

interface GreetingHeadingProps {
	readonly as: "h1" | "h2";
	readonly className?: string;
	readonly user: Pick<User, "globalName" | "username">;
}
