import { isBot } from "isbot";
import { type NextRequest, NextResponse } from "next/server";
import { isProtectedPath } from "@/lib/protected-routes.ts";
import { REDIRECT_TO_COOKIE, SIGN_IN_URL, TOKEN_COOKIE } from "@/utils/constants.ts";

export function proxy(request: NextRequest) {
	if (
		!isProtectedPath(request.nextUrl.pathname) ||
		request.cookies.get(TOKEN_COOKIE)?.value ||
		isBot(request.headers.get("user-agent"))
	) {
		return NextResponse.next();
	}

	const response = NextResponse.redirect(new URL(SIGN_IN_URL, request.url));
	response.cookies.set(REDIRECT_TO_COOKIE, request.nextUrl.pathname, {
		httpOnly: true,
		maxAge: 60,
		path: "/",
		sameSite: "lax",
		secure: true,
	});

	return response;
}

export const config = {
	matcher: [
		{
			missing: [
				{ key: "token", type: "cookie" },
				{ key: "next-router-prefetch", type: "header" },
				{ key: "purpose", type: "header", value: "prefetch" },
			],
			source: "/(guilds(?:/.*)?|profile(?:/.*)?|levels/[^/]+/me)",
		},
	],
};
