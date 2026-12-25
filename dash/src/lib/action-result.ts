import { isHTTPError } from "ky";

/**
 * What a server function that writes resolves to: the API's answer, or its refusal as data. A refusal is expected (a
 * limit, a missing permission), and an error thrown by a server function reaches the browser without its message.
 */
export type ActionResult<Data extends object = object> =
	| (Data & { readonly ok: true })
	| { readonly error: string; readonly ok: false };

/** Resolves `request` as an `ActionResult`, logging a refusal as `what` failing. Anything but a refusal is thrown. */
export async function refusalAsData<Data extends object>(
	what: string,
	request: Promise<Data>,
): Promise<ActionResult<Data>> {
	try {
		return { ...(await request), ok: true };
	} catch (error) {
		if (!isHTTPError(error)) {
			throw error;
		}

		console.error(`Failed to ${what}:`, error.data);
		return { error: error.message, ok: false };
	}
}

/**
 * The data of a request the API accepted. A refusal is thrown with the API's message, for a `mutationFn`: the mutation
 * then only succeeds when the write did.
 */
export function accepted<Data extends object>(result: ActionResult<Data>): Data {
	if (!result.ok) {
		throw new Error(result.error);
	}

	return result;
}
