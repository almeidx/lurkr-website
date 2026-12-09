import { Button } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { ErrorState } from "@/components/error-state.tsx";
import { ServerError } from "@/lib/server-error.ts";

export function NotFound() {
	return (
		<ErrorState description="The page you're looking for doesn't exist." statusCode={404} title="Page not found">
			<Link className={buttonVariants({ variant: "primary" })} to="/">
				Back to home
			</Link>
		</ErrorState>
	);
}

export function RouteError({ error }: ErrorComponentProps) {
	console.error(error);

	return (
		<ErrorState description="Something went wrong. Please try again later." statusCode={500} title="Error">
			<ErrorDigest error={error} />
		</ErrorState>
	);
}

export function RootError({ error, reset }: ErrorComponentProps) {
	const router = useRouter();
	const queryErrors = useQueryErrorResetBoundary();

	console.error(error);

	async function retry() {
		// A query that failed is fetched again only once its error is reset
		queryErrors.reset();
		await router.invalidate();
		reset();
	}

	return (
		<ErrorState description="An unexpected error occurred." statusCode={500} title="Something went wrong">
			<Button onPress={retry} variant="primary">
				Try again
			</Button>
			<ErrorDigest error={error} />
		</ErrorState>
	);
}

function ErrorDigest({ error }: { readonly error: unknown }) {
	return error instanceof ServerError ? <p className="mt-4 font-mono text-xs text-muted">{error.digest}</p> : null;
}
