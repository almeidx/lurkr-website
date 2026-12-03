import { buttonVariants } from "@heroui/styles";
import { type ErrorComponentProps, Link } from "@tanstack/react-router";
import { ErrorState } from "@/components/error-state.tsx";

export function UnknownGuildOrMissingAccess() {
	return (
		<ErrorState
			description="This server does not exist, or you do not have access to configure it."
			statusCode={404}
			title="Server not found"
		>
			<Link className={buttonVariants({ variant: "primary" })} to="/guilds">
				Back to servers
			</Link>
		</ErrorState>
	);
}

export function GuildError({ error }: ErrorComponentProps) {
	console.error("Failed to load dashboard pages", error);

	return <UnknownGuildOrMissingAccess />;
}
