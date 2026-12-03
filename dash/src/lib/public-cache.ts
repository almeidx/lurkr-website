import { publicApi } from "@/lib/api.ts";

const CACHE_NAME = "lurkr-api";

export async function cachedPublicGet<Data>(path: string, maxAge: number, headers?: Record<string, string>) {
	const cache = await caches.open(CACHE_NAME);
	const key = `${import.meta.env.VITE_API_URL}/${path}`;

	const hit = await cache.match(key);
	if (hit) {
		return (await hit.json()) as Data;
	}

	const data = await publicApi.get(path, { headers }).json<Data>();

	await cache.put(key, Response.json(data, { headers: { "Cache-Control": `public, max-age=${maxAge}` } }));

	return data;
}
