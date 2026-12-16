import {
	array,
	check,
	literal,
	maxLength,
	maxValue,
	minLength,
	nullable,
	number,
	pipe,
	rawCheck,
	regex,
	safeInteger,
	string,
	transform,
	trim,
} from "valibot";
import { MAX_VANITY_LENGTH, MIN_VANITY_LENGTH, VANITY_REGEX_SOURCE } from "@/modules/dashboard/limits.ts";
import { SNOWFLAKE_REGEX } from "@/utils/snowflake.ts";
import { Time } from "@/utils/time.ts";

export const vanitySchema = pipe(
	string(),
	minLength(MIN_VANITY_LENGTH),
	maxLength(MAX_VANITY_LENGTH),
	regex(new RegExp(VANITY_REGEX_SOURCE)),
);

export const emptyStringToNull = pipe(
	literal(""),
	transform(() => null),
);

const NOT_AN_INTEGER = "Expected a whole number";

/** A whole number typed in a text box, as the box holds it. */
export const coerceToInt = pipe(
	string(),
	trim(),
	// Before `Number()`, which reads `""` as 0 and accepts hex and exponent forms
	regex(/^[+-]?\d+$/, NOT_AN_INTEGER),
	transform(Number),
	safeInteger(NOT_AN_INTEGER),
);

export const requiredSnowflake = pipe(string(), regex(SNOWFLAKE_REGEX));
/** A single picked channel or role, `null` when none is. */
export const snowflake = nullable(requiredSnowflake);

/** Whole minutes, where 0 turns the setting off (`null`). Outputs milliseconds. */
export function minuteInterval(min: number, max: number) {
	// One pipe rather than a union with the off value: a union reports a value out of range as of neither type
	return pipe(
		number(),
		safeInteger(NOT_AN_INTEGER),
		check((minutes) => minutes === 0 || minutes >= min, `Expected at least ${minutesText(min)}`),
		maxValue(max, `Expected at most ${minutesText(max)}`),
		transform((minutes) => (minutes === 0 ? null : minutes * Time.Minutes)),
	);
}

function minutesText(minutes: number) {
	return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

/** The ids picked in a channel or role selector. */
export function snowflakeList(max: number) {
	return pipe(array(requiredSnowflake), maxLength(max));
}

/**
 * Reports each entry of a list whose `field` an earlier entry has too, under that field of the entry. It runs once
 * every entry is valid.
 */
export function uniqueBy<Item extends Record<string, unknown>>(
	field: keyof Item & string,
	message: string,
	/** What makes two entries the same, when it is more than `field`. */
	key: (item: Item) => unknown = (item) => item[field],
) {
	return rawCheck<Item[]>(({ addIssue, dataset }) => {
		if (!dataset.typed) {
			return;
		}

		const seen = new Set<unknown>();

		for (const [index, item] of dataset.value.entries()) {
			const itemKey = key(item);

			if (seen.has(itemKey)) {
				addIssue({
					message,
					path: [
						{ input: dataset.value, key: index, origin: "value", type: "array", value: item },
						{ input: item, key: field, origin: "value", type: "object", value: item[field] },
					],
				});
			}

			seen.add(itemKey);
		}
	});
}
