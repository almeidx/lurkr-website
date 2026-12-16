import { createIsomorphicFn } from "@tanstack/react-start";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

const TOKEN_COOKIE = "token";

const cookieDomain = import.meta.env.VITE_COOKIE_DOMAIN;

// A cookie is only deleted under the scope it was set with
const TOKEN_COOKIE_SCOPE = cookieDomain ? ({ domain: cookieDomain, path: "/" } as const) : ({ path: "/" } as const);

// The user's API token. The cookie is HttpOnly and this module is also bundled for the browser: all three do nothing
// there.

export const getToken = createIsomorphicFn().server(() => getCookie(TOKEN_COOKIE));

export const setToken = createIsomorphicFn().server((token: string, maxAge: number) => {
	setCookie(TOKEN_COOKIE, token, { ...TOKEN_COOKIE_SCOPE, httpOnly: true, maxAge, sameSite: "lax", secure: true });
});

export const clearToken = createIsomorphicFn().server(() => {
	deleteCookie(TOKEN_COOKIE, TOKEN_COOKIE_SCOPE);
});
