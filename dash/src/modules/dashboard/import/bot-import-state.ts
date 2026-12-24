import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type {
	GetImportStatusResponse,
	LevelingImportError,
	StartImportOutcome,
} from "@/modules/dashboard/import/api-types.ts";
import { Time } from "@/utils/time.ts";

/** Where the import of another bot's levels stands. */
export type BotImportState =
	/** Nothing to show: there was no import yet, or its status could not be read. */
	| { readonly status: "none" }
	/** Started from this page, and its status has not shown up yet. */
	| { readonly status: "starting" }
	/** `dates` are those of the import before it, if there was one. */
	| { readonly status: "startFailed"; readonly dates: ImportDates | null }
	/** The API refused to start another import so soon after the last one. */
	| { readonly status: "rateLimited" }
	| { readonly status: "running"; readonly dates: ImportDates; readonly progress: number; readonly updatedAt: Date }
	| {
			readonly status: "completed";
			readonly dates: ImportDates;
			readonly isWithinHour: boolean;
			readonly progress: number;
	  }
	| {
			readonly status: "failed";
			readonly dates: ImportDates;
			readonly error: LevelingImportError;
			readonly isWithinHour: boolean;
	  };

export interface ImportDates {
	/** `null` while it runs, and for a failed import that the API never marked as completed. */
	readonly completedAt: Date | null;
	readonly createdAt: Date;
}

/**
 * Works out the state from how the last start from this page went (`null` before one has an answer) and the guild's
 * latest import, as it was read at `readAt`.
 */
export function botImportState(
	start: StartImportOutcome | null,
	latest: OptionalResource<GetImportStatusResponse>,
	readAt: number,
): BotImportState {
	const latestImport = latest.status === "found" ? latest.data : null;
	const dates = latestImport && importDates(latestImport);
	const isRunning = !!latestImport && !latestImport.error && !latestImport.completedAt;
	const isWithinHour = !!dates && readAt - dates.createdAt.getTime() < Time.Hours;

	// An import that is running or this recent would have kept the button from starting another: it showed up after a
	// start that was refused or got no answer, and says more than that answer does
	if (!isRunning && !isWithinHour) {
		if (start === "rateLimited") {
			return { status: "rateLimited" };
		}

		if (start === "failed") {
			return { dates, status: "startFailed" };
		}
	}

	if (!latestImport || !dates) {
		return { status: start === "started" ? "starting" : "none" };
	}

	const { error, progress, updatedAt } = latestImport;

	if (error) {
		return { dates, error, isWithinHour, status: "failed" };
	}

	return isRunning
		? { dates, progress, status: "running", updatedAt: new Date(updatedAt) }
		: { dates, isWithinHour, progress, status: "completed" };
}

function importDates({ completedAt, createdAt }: GetImportStatusResponse): ImportDates {
	return { completedAt: completedAt ? new Date(completedAt) : null, createdAt: new Date(createdAt) };
}

/** What keeps another import from being started, or `null` when nothing does. */
export function importBlock(state: BotImportState): "rateLimited" | "running" | null {
	switch (state.status) {
		case "running":
		case "rateLimited":
			return state.status;

		case "completed":
		case "failed":
			return state.isWithinHour ? "rateLimited" : null;

		case "none":
		case "startFailed":
		case "starting":
			return null;
	}
}

/** Whether the latest import is expected to change on its own. */
export function isImportPolled({ status }: BotImportState) {
	return status === "starting" || status === "running";
}
