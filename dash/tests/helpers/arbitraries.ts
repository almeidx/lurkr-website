import * as fc from "fast-check";

export const anySnowflake = fc.bigInt({ max: 10n ** 19n - 1n, min: 10n ** 16n }).map(String);

export function anySnowflakes(maxLength: number, minLength = 0) {
	return fc.uniqueArray(anySnowflake, { maxLength, minLength });
}

/** One of the characters of `characters`. */
export function anyCharacterOf(characters: string) {
	return fc.nat(characters.length - 1).map((index) => characters.charAt(index));
}
