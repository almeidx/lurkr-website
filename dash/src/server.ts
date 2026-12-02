import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";
import { SECURITY_HEADERS } from "@/lib/security-headers.ts";
import { reportServerError, ServerError } from "@/lib/server-error.ts";

const startFetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({
	async fetch(request, requestOptions) {
		const { pathname, search } = new URL(request.url);

		if (pathname.startsWith("//")) {
			return new Response(null, {
				headers: { ...SECURITY_HEADERS, Location: `/${pathname.replace(/^\/+/, "")}${search}` },
				status: 308,
			});
		}

		try {
			return await startFetch(request, requestOptions);
		} catch (error) {
			const reported = reportServerError(`${request.method} ${pathname} failed`, error);
			const digest = reported instanceof ServerError ? ` (${reported.digest})` : "";

			return new Response(`Internal Server Error${digest}`, {
				headers: { ...SECURITY_HEADERS, "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
				status: 500,
			});
		}
	},
});
