import { buttonVariants } from "@heroui/styles";
import { type ErrorComponentProps, Link } from "@tanstack/react-router";
import { ErrorState } from "@/components/error-state.tsx";
import { RetryableError } from "@/components/route-errors.tsx";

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

/** A guild, or a page of its dashboard, that could not be read. One that is unknown is a `notFound()` instead. */
export function GuildError(props: ErrorComponentProps) {
	return (
		<RetryableError
			{...props}
			description="Something went wrong while loading this server. Please try again."
			title="This server could not be loaded"
		/>
	);
}
