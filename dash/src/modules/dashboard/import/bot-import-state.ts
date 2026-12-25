import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type {
	GetImportStatusResponse,
	LevelingImportError,
	StartImportOutcome,
} from "@/modules/dashboard/import/api-types.ts";
import { Time } from "@/utils/time.ts";

/** How the last start from this page went: `null` before there was one, `pending` until it is answered. */
export type ImportStart = StartImportOutcome | "pending" | null;

/** Where the import of another bot's levels stands. */
export type BotImportState =
	/** Nothing to show: there was no import yet. */
	| { readonly status: "none" }
	/** An import may be running or not. */
	| { readonly status: "unreadable" }
	/** Being started from this page, or started and yet to show up as the latest import. */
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

/** Works out the state from the last start from this page and the guild's latest import, as it was read at `readAt`. */
export function botImportState(
	start: ImportStart,
	latest: OptionalResource<GetImportStatusResponse>,
	readAt: number,
): BotImportState {
	if (latest === "unreadable") {
		return { status: start === "pending" || start === "started" ? "starting" : "unreadable" };
	}

	const dates = latest && importDates(latest);
	const isRunning = !!latest && !latest.error && !latest.completedAt;
	const isWithinHour = !!dates && readAt - dates.createdAt.getTime() < Time.Hours;

	// An import that is running or this recent would have kept the button from starting another: it showed up after
	// the start, and says more than the answer to it does
	if (!isRunning && !isWithinHour) {
		if (start === "pending") {
			return { status: "starting" };
		}

		if (start === "rateLimited") {
			return { status: "rateLimited" };
		}

		if (start === "failed") {
			return { dates, status: "startFailed" };
		}
	}

	if (!latest || !dates) {
		return { status: start === "started" ? "starting" : "none" };
	}

	const { error, progress, updatedAt } = latest;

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
export function importBlock(state: BotImportState): "rateLimited" | "running" | "unreadable" | null {
	switch (state.status) {
		case "running":
		case "starting":
			return "running";

		case "rateLimited":
		case "unreadable":
			return state.status;

		case "completed":
		case "failed":
			return state.isWithinHour ? "rateLimited" : null;

		case "none":
		case "startFailed":
			return null;
	}
}

/**
 * Whether a read of the latest import failed with one already `known` (`undefined` before the first read), which is
 * then kept. A first read that fails is shown instead.
 */
export function isKnownImportKept(
	read: OptionalResource<GetImportStatusResponse>,
	known: OptionalResource<GetImportStatusResponse> | undefined,
) {
	return read === "unreadable" && known !== undefined && known !== "unreadable";
}

/** Whether to read the latest import again: it is expected to change on its own, or the last read failed. */
export function isImportPolled({ status }: BotImportState, hasLastReadFailed: boolean) {
	return hasLastReadFailed || status === "starting" || status === "running" || status === "unreadable";
}
