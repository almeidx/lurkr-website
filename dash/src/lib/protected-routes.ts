// Pathnames that require a signed-in user. `src/proxy.ts` sends signed-out visitors of these to sign in, and
// the auth callback only sends them back to one of these.
const PROTECTED_ROUTES = [/^\/guilds(?:\/|$)/, /^\/profile(?:\/|$)/, /^\/levels\/[^/]+\/me$/];

export function isProtectedPath(pathname: string) {
	return PROTECTED_ROUTES.some((route) => route.test(pathname));
}
