import { isSnowflake, type Snowflake } from "@/utils/snowflake.ts";

/**
 * Where the looked up server comes from: the URL's hash, or what was last typed or picked on the page. `hash` is the
 * one last seen since: only a change of it can take over from what was typed.
 */
export type LookupSource =
	| { readonly status: "linked" }
	| { readonly hash: string; readonly status: "typed"; readonly term: string };

export const initialLookupSource: LookupSource = { status: "linked" };

/** The server a term or a hash names, or `null` when it is not an ID. */
export function lookupGuildId(text: string): Snowflake | null {
	return isSnowflake(text) ? text : null;
}

/**
 * Typing writes the server it names to the hash, or takes the hash off when it names none. So a hash that changes to name
 * another server, or none, came from a link or the browser's history, and wins.
 */
export function settleLookupSource(source: LookupSource, hash: string): LookupSource {
	if (source.status === "linked" || hash === source.hash) return source;

	return lookupGuildId(source.term) === lookupGuildId(hash) ? { ...source, hash } : initialLookupSource;
}

/** The text in the field. A hash that is not an ID is not shown. */
export function lookupTerm(source: LookupSource, hash: string): string {
	return source.status === "typed" ? source.term : (lookupGuildId(hash) ?? "");
}
