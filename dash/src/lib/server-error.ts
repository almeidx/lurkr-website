import { createSerializationAdapter, isNotFound, isRedirect } from "@tanstack/react-router";
import { isHTTPError, isKyError } from "ky";

const MAX_CAUSE_DEPTH = 3;

export class ServerError extends Error {
	public readonly digest: string;

	public constructor(digest: string) {
		super("An unexpected server error occurred");
		this.name = "ServerError";
		this.digest = digest;
	}
}

export const serverErrorAdapter = createSerializationAdapter({
	fromSerializable: (digest: string) => new ServerError(digest),
	key: "lurkr-server-error",
	test: (value): value is ServerError => value instanceof ServerError,
	toSerializable: (error) => error.digest,
});

export function reportServerError(context: string, error: unknown): unknown {
	if (error instanceof ServerError || error instanceof Response || isRedirect(error) || isNotFound(error)) {
		return error;
	}

	const digest = crypto.randomUUID().slice(0, 8);
	console.error(`[${digest}] ${context}:`, loggableError(error));
	return new ServerError(digest);
}

function loggableError(error: unknown, depth = 0): unknown {
	try {
		if (isKyError(error)) {
			const request: unknown = "request" in error ? error.request : undefined;

			return {
				message: error.message,
				method: request instanceof Request ? request.method : undefined,
				name: error.name,
				path: request instanceof Request ? new URL(request.url).pathname : undefined,
				status: isHTTPError(error) ? error.response.status : undefined,
			};
		}

		if (!(error instanceof Error)) {
			return typeof error === "object" && error !== null ? { kind: "unknown" } : error;
		}

		const copy: Error = Object.create(Object.getPrototypeOf(error));
		Object.defineProperties(copy, {
			message: { value: error.message },
			stack: { value: error.stack },
		});
		if (depth < MAX_CAUSE_DEPTH && error.cause !== undefined) {
			Object.defineProperty(copy, "cause", { value: loggableError(error.cause, depth + 1) });
		}
		return copy;
	} catch {
		return { kind: "unknown" };
	}
}
