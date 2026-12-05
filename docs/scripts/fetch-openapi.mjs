import { existsSync } from "node:fs";
import { rename, rm, writeFile } from "node:fs/promises";

const SPEC_URL = "https://api.lurkr.gg/v2/docs/json";
const OUTPUT = new URL("../openapi.json", import.meta.url);
const TEMPORARY_OUTPUT = new URL("../openapi.json.tmp", import.meta.url);

// `dev` passes this, so that a previously fetched spec is used when the API cannot be reached
const allowCached = process.argv.includes("--allow-cached");

let document;

try {
	const response = await fetch(SPEC_URL, { signal: AbortSignal.timeout(5000) });
	if (!response.ok) {
		throw new Error(`Failed to fetch OpenAPI spec from ${SPEC_URL}: ${response.status} ${response.statusText}`);
	}

	if (!response.headers.get("content-type")?.includes("application/json")) {
		throw new Error(`Expected JSON response from openapi spec, but got ${response.headers.get("content-type")}`);
	}

	document = await response.bytes();
} catch (error) {
	if (!allowCached || !existsSync(OUTPUT)) {
		throw error;
	}

	console.warn(`[openapi] using the existing openapi.json: ${error instanceof Error ? error.message : error}`);
}

if (document) {
	// Written beside the spec and renamed over it, so a failed write cannot leave a truncated spec behind
	try {
		await writeFile(TEMPORARY_OUTPUT, document);
		await rename(TEMPORARY_OUTPUT, OUTPUT);
	} catch (error) {
		await rm(TEMPORARY_OUTPUT, { force: true });
		throw error;
	}

	console.log(`[openapi] wrote ${document.byteLength} bytes to openapi.json`);
}
