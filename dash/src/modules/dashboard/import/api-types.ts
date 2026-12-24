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

/** The answer to starting an import. */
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
