import { Alert, Spinner } from "@heroui/react";
import { type GetImportStatusResponse, LevelingImportError } from "@/modules/dashboard/import/api-types.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";

export function ImportStatusTitle({ createdAt, completedAt }: { createdAt: Date; completedAt: Date | null }) {
	return (
		<div className="text-sm text-muted">
			Started <RelativeTime date={createdAt} />
			{completedAt ? (
				<>
					{" "}
					- Completed <RelativeTime date={completedAt} />
				</>
			) : null}
		</div>
	);
}

function RelativeTime({ date }: { readonly date: Date }) {
	return (
		<time dateTime={date.toISOString()} suppressHydrationWarning title={date.toLocaleString("en-GB")}>
			{dateToRelativeTimeAgo(date, "en-GB")}
		</time>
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

	return (
		<Alert status="accent">
			<Alert.Indicator>
				<Spinner size="sm" />
			</Alert.Indicator>
			<Alert.Content>
				<Alert.Title>
					The leveling import is still in progress. Last update <RelativeTime date={new Date(importStatus.updatedAt)} />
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
