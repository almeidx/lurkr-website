import { maxLength, minLength, pipe, regex, string } from "valibot";

export const MIN_VANITY_LENGTH = 2;
export const MAX_VANITY_LENGTH = 32;

/** A leaderboard's vanity: the name its guild chose for its address, in place of the guild's id. */
export const vanitySchema = pipe(
	string(),
	minLength(MIN_VANITY_LENGTH),
	maxLength(MAX_VANITY_LENGTH),
	regex(/^[\da-z]+$/),
);
