import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { getCookie, getRequest, setResponseStatus } from "@tanstack/react-start/server";
import { contentSecurityPolicy, SECURITY_HEADERS } from "@/lib/security-headers.ts";
import { reportServerError, ServerError, serverErrorAdapter } from "@/lib/server-error.ts";
import { TOKEN_COOKIE } from "@/utils/constants.ts";

const SERVER_FN_PATH_PREFIX = "/_serverFn/";

const PRIVATE_CACHE_CONTROL = "private, no-store";

const securityMiddleware = createMiddleware().server(async ({ handlerType, next }) => {
	const nonce = btoa(crypto.randomUUID());

	const headers = new Headers(SECURITY_HEADERS);
	headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
	const isPrivate = handlerType === "serverFn" || getCookie(TOKEN_COOKIE) !== undefined;

	const result = await next({ context: { nonce } });

	let { response } = result;
	try {
		applyHeaders(response.headers, headers, isPrivate);
	} catch {
		response = new Response(response.body, response);
		applyHeaders(response.headers, headers, isPrivate);
	}

	return { ...result, response };
});

const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
});

const serverFnErrorMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
	try {
		return await next();
	} catch (error) {
		const reported = reportServerError("Server function failed", error);
		if (reported instanceof ServerError && new URL(getRequest().url).pathname.startsWith(SERVER_FN_PATH_PREFIX)) {
			setResponseStatus(500);
		}
		throw reported;
	}
});

export const startInstance = createStart(() => ({
	functionMiddleware: [serverFnErrorMiddleware],
	requestMiddleware: [securityMiddleware, csrfMiddleware],
	serializationAdapters: [serverErrorAdapter],
}));

function applyHeaders(target: Headers, source: Headers, isPrivate: boolean) {
	for (const [name, value] of source) {
		target.set(name, value);
	}

	if (isPrivate && !target.has("Cache-Control")) {
		target.set("Cache-Control", PRIVATE_CACHE_CONTROL);
	}
}
