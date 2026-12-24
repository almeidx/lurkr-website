import { Alert, Spinner } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { LevelingImportError } from "@/modules/dashboard/import/api-types.ts";
import type { BotImportState, ImportDates } from "@/modules/dashboard/import/bot-import-state.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";

type ShownState = Exclude<BotImportState, { status: "none" | "rateLimited" }>;

export function ImportStatus({ state }: { readonly state: BotImportState }) {
	// The button's tooltip explains the rate limit
	if (state.status === "none" || state.status === "rateLimited") {
		return null;
	}

	return (
		<Section>
			<div className="flex flex-wrap items-center gap-4">
				<h3 className={typographyVariants({ type: "h5" }).base()}>Import Status</h3>

				{"dates" in state && state.dates && <ImportTimes {...state.dates} />}
			</div>

			<ImportAlert state={state} />
		</Section>
	);
}

function ImportTimes({ completedAt, createdAt }: ImportDates) {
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

function ImportAlert({ state }: { readonly state: ShownState }) {
	switch (state.status) {
		case "startFailed":
			return <ImportFailed message="Failed to start. Please, try again later." />;

		case "failed":
			return <ImportFailed message={getImportStatusErrorText(state.error)} />;

		case "starting":
			return (
				<Alert status="accent">
					<Alert.Indicator>
						<Spinner size="sm" />
					</Alert.Indicator>
					<Alert.Content>
						<Alert.Title>The leveling import is starting…</Alert.Title>
					</Alert.Content>
				</Alert>
			);

		case "unreadable":
			return (
				<Alert status="warning">
					<Alert.Indicator />
					<Alert.Content>
						<Alert.Title>We could not check for an earlier import.</Alert.Title>
						<Alert.Description>
							This page tries again every few seconds. You can start an import once it has checked.
						</Alert.Description>
					</Alert.Content>
				</Alert>
			);

		case "completed":
			return (
				<Alert status="success">
					<Alert.Indicator />
					<Alert.Content>
						<Alert.Title>The leveling import has completed successfully.</Alert.Title>
						<Alert.Description>{state.progress.toLocaleString("en")} users were imported.</Alert.Description>
					</Alert.Content>
				</Alert>
			);

		case "running":
			return (
				<Alert status="accent">
					<Alert.Indicator>
						<Spinner size="sm" />
					</Alert.Indicator>
					<Alert.Content>
						<Alert.Title>
							The leveling import is still in progress. Last update <RelativeTime date={state.updatedAt} />.
						</Alert.Title>
						<Alert.Description>{state.progress.toLocaleString("en")} users imported so far.</Alert.Description>
					</Alert.Content>
				</Alert>
			);
	}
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
