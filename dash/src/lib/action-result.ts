import { isHTTPError } from "ky";

/**
 * What a write came to: the API's answer, or its refusal as data. A server function that writes resolves to it: a
 * refusal is expected (a limit, a missing permission), and an error it throws reaches the browser without its message.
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
