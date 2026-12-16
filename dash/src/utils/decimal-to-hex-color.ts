const DEFAULT_ROLE_COLOR = "#99aab5";

/** A colour as Discord stores it, a number, in the notation of CSS. */
export function decimalColorToHex(decimal: number) {
	return `#${decimal.toString(16).padStart(6, "0")}` as const;
}

/** The colour of a role. One without a colour is stored as 0, which Discord draws grey. */
export function decimalRoleColorToHex(decimal: number) {
	return decimal === 0 ? DEFAULT_ROLE_COLOR : decimalColorToHex(decimal);
}
