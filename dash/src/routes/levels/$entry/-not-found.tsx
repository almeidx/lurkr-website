import { buttonVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import { ErrorState } from "@/components/error-state.tsx";

export function LeaderboardNotFound() {
	return (
		<ErrorState
			description="This server does not exist or does not have the leveling system enabled."
			statusCode={404}
			title="Leaderboard not found"
		>
			<Link className={buttonVariants({ variant: "primary" })} to="/levels">
				Back to leaderboards
			</Link>
		</ErrorState>
	);
}
