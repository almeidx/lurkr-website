// Pathnames that require a signed-in user. Their routes call `requireSignIn` before loading, and a sign-in only sends
// users back to one of these.
const PROTECTED_ROUTES = [/^\/guilds(?:\/|$)/, /^\/profile(?:\/|$)/, /^\/levels\/[^/]+\/me$/];

/** On the sign-in URL: the protected page a signed-out visitor asked for, for that sign-in to go back to. */
export const RETURN_PATH_PARAM = "returnPath";

export function isProtectedPath(pathname: string) {
	return PROTECTED_ROUTES.some((route) => route.test(pathname));
}
