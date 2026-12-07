import { fallback, integer, maxValue, minValue, number, optional, pipe, transform } from "valibot";

/**
 * A page number in the URL, from 1 to `max`. The first page, and a missing or invalid one, read as `undefined`, which a
 * route takes as the first page and leaves out of the URL.
 */
export function searchPage(max: number) {
	return fallback(
		optional(
			pipe(
				number(),
				integer(),
				minValue(1),
				maxValue(max),
				transform((page) => (page === 1 ? undefined : page)),
			),
		),
		// oxlint-disable-next-line unicorn/no-useless-undefined -- `fallback` needs the value an invalid page reads as
		undefined,
	);
}
