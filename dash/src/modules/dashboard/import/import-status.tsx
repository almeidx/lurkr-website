import { Alert, Spinner } from "@heroui/react";
import { LevelingImportError } from "@/modules/dashboard/import/api-types.ts";
import type { GetImportStatusResponse } from "@/modules/dashboard/import/api.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";

export function ImportStatusTitle({ createdAt, completedAt }: { createdAt: Date; completedAt: Date | null }) {
	const createdAt_ = new Date(createdAt);
	const completedAt_ = completedAt && new Date(completedAt);

	return (
		<div className="text-sm text-muted">
			Started{" "}
			<time dateTime={createdAt_.toISOString()} suppressHydrationWarning title={createdAt_.toLocaleString("en-GB")}>
				{dateToRelativeTimeAgo(createdAt_, "en-GB")}
			</time>
			{completedAt_ ? (
				<>
					{" "}
					- Completed{" "}
					<time
						dateTime={completedAt_.toISOString()}
						suppressHydrationWarning
						title={completedAt_.toLocaleString("en-GB")}
					>
						{dateToRelativeTimeAgo(completedAt_, "en-GB")}
					</time>
				</>
			) : null}
		</div>
	);
}

export function ImportStatus({ importStatus, started, startFailed }: ImportStatusProps) {
	if (startFailed) {
		return <ImportFailed message="Failed to start. Please, try again later." />;
	}

	if (!importStatus) {
		return started ? (
			<Alert status="accent">
				<Alert.Indicator>
					<Spinner size="sm" />
				</Alert.Indicator>
				<Alert.Content>
					<Alert.Title>The leveling import is starting…</Alert.Title>
				</Alert.Content>
			</Alert>
		) : null;
	}

	if (importStatus.error) {
		return <ImportFailed message={getImportStatusErrorText(importStatus.error)} />;
	}

	if (importStatus.completedAt) {
		return (
			<Alert status="success">
				<Alert.Indicator />
				<Alert.Content>
					<Alert.Title>The leveling import has completed successfully.</Alert.Title>
					<Alert.Description>{importStatus.progress.toLocaleString("en")} users were imported.</Alert.Description>
				</Alert.Content>
			</Alert>
		);
	}

	const updatedAt_ = new Date(importStatus.updatedAt);

	return (
		<Alert status="accent">
			<Alert.Indicator>
				<Spinner size="sm" />
			</Alert.Indicator>
			<Alert.Content>
				<Alert.Title>
					The leveling import is still in progress. Last update{" "}
					<time dateTime={updatedAt_.toISOString()} suppressHydrationWarning title={updatedAt_.toLocaleString("en-GB")}>
						{dateToRelativeTimeAgo(updatedAt_, "en-GB")}
					</time>
					.
				</Alert.Title>
				<Alert.Description>{importStatus.progress.toLocaleString("en")} users imported so far.</Alert.Description>
			</Alert.Content>
		</Alert>
	);
}

function ImportFailed({ message }: { readonly message: string }) {
	return (
		<Alert status="danger">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>The leveling import has failed.</Alert.Title>
				<Alert.Description>{message}</Alert.Description>
			</Alert.Content>
		</Alert>
	);
}

function getImportStatusErrorText(error: LevelingImportError): string {
	switch (error) {
		case LevelingImportError.LeaderboardNotFound:
			return "The other bots leaderboard could not be found. Make sure it is enabled and is set to public.";

		case LevelingImportError.PrivateLeaderboard:
			return "The other bots leaderboard is private. Make sure it is set to public.";

		case LevelingImportError.LeaderboardEmpty:
			return "The other bots leaderboard is empty. Make sure there are users in the leaderboard.";

		case LevelingImportError.RateLimited:
			return "Lurkr is currently being rate limited by the other bot. Please try again later.";

		case LevelingImportError.SchemaMismatch:
		case LevelingImportError.NonJSONResponse:
			return "The other bot returned an unexpected response. Please try again later.";

		default:
			return "An unknown error occurred. Please try again later.";
	}
}

interface ImportStatusProps {
	readonly importStatus: GetImportStatusResponse | null;
	/** Whether the last start of an import from this page succeeded. */
	readonly started: boolean;
	/** Whether the last start of an import from this page failed. */
	readonly startFailed: boolean;
}
