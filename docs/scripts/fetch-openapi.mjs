import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const SPEC_URL = "https://api.lurkr.gg/v2/docs/json";
const OUTPUT = new URL("../openapi.json", import.meta.url);

// `dev` passes this, so that a previously fetched spec is used when the API cannot be reached
const allowCached = process.argv.includes("--allow-cached");

try {
	const response = await fetch(SPEC_URL, { signal: AbortSignal.timeout(5000) });
	if (!response.ok) {
		throw new Error(`Failed to fetch OpenAPI spec from ${SPEC_URL}: ${response.status} ${response.statusText}`);
	}

	if (!response.headers.get("content-type")?.includes("application/json")) {
		throw new Error(`Expected JSON response from openapi spec, but got ${response.headers.get("content-type")}`);
	}

	const document = await response.bytes();

	await writeFile(OUTPUT, document);
	console.log(`[openapi] wrote ${document.byteLength} bytes to openapi.json`);
} catch (error) {
	if (!allowCached || !existsSync(OUTPUT)) {
		throw error;
	}

	console.warn(`[openapi] using the existing openapi.json: ${error instanceof Error ? error.message : error}`);
}
