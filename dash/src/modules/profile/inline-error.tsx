import { useState } from "react";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/** The failure a section of the profile shows under its own controls. */
export function useInlineError() {
	const [error, setError] = useState<string | null>(null);

	return {
		error,
		/**
		 * The options of a mutation whose failure shows inline, as the API's message or else as `fallback`, until the next
		 * write starts.
		 */
		reportTo: (fallback: string) => ({
			onError: (failure: unknown) => setError(extractErrorMessage(failure, fallback)),
			onMutate: () => setError(null),
		}),
		setError,
	};
}

export function InlineError({ error }: { readonly error: string | null }) {
	return error && <p className="text-sm text-danger-soft-foreground">{error}</p>;
}
