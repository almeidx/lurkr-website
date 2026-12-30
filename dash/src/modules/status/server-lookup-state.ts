import { isSnowflake, type Snowflake } from "@/utils/snowflake.ts";

/**
 * Where the looked up server comes from: the URL's hash, or what was last typed or picked on the page (`null` when that
 * names none). `hash` is the one last seen since: only a change of it can take over from what was picked.
 */
export type LookupSource =
	| { readonly guildId: Snowflake | null; readonly hash: string; readonly status: "picked" }
	| { readonly status: "linked" };

export const initialLookupSource: LookupSource = { status: "linked" };

/** The server a term or a hash names, or `null` when it is not an ID. */
export function lookupGuildId(text: string): Snowflake | null {
	return isSnowflake(text) ? text : null;
}

/**
 * Picking a server writes it to the hash, and picking none takes the hash off. So a hash that changes to name another
 * server, or none, came from a link or the browser's history, and wins.
 */
export function settleLookupSource(source: LookupSource, hash: string): LookupSource {
	if (source.status === "linked" || hash === source.hash) return source;

	return source.guildId === lookupGuildId(hash) ? { ...source, hash } : initialLookupSource;
}

/** The server looked up, or `null` when there is none. */
export function lookedUpGuildId(source: LookupSource, hash: string): Snowflake | null {
	return source.status === "picked" ? source.guildId : lookupGuildId(hash);
}
