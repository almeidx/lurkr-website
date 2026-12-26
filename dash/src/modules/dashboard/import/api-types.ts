export const LevelingImportBot = {
	Amari: "Amari",
	Mee6: "Mee6",
	Polaris: "Polaris",
} as const;

export type LevelingImportBot = (typeof LevelingImportBot)[keyof typeof LevelingImportBot];

export const LevelingImportError = {
	CancelledByJob: "CancelledByJob",
	Exception: "Exception",
	LeaderboardEmpty: "LeaderboardEmpty",
	LeaderboardNotFound: "LeaderboardNotFound",
	NonJSONResponse: "NonJSONResponse",
	PrivateLeaderboard: "PrivateLeaderboard",
	RateLimited: "RateLimited",
	SchemaMismatch: "SchemaMismatch",
} as const;

export type LevelingImportError = (typeof LevelingImportError)[keyof typeof LevelingImportError];

/** Why an import could not be started. */
export const StartImportError = {
	RateLimited: 0,
	Unknown: 1,
} as const;

export type StartImportError = (typeof StartImportError)[keyof typeof StartImportError];

/** How starting an import went. */
export type StartImportOutcome = "failed" | "rateLimited" | "started";

export interface GetImportStatusResponse {
	createdAt: string;
	updatedAt: string;
	completedAt: string | null;
	progress: number;
	rewardsCount: number;
	bot: LevelingImportBot;
	error: LevelingImportError | null;
}
