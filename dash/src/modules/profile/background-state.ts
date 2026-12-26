import { BACKGROUND_MAX_FILE_SIZE_MB, BACKGROUND_TYPES } from "@/modules/profile/limits.ts";

/** What the background editor is doing: at most one dialog is open, and a request in flight owns it until it settles. */
export type BackgroundState =
	/** `error` is why the last picked file was rejected. */
	| { readonly status: "idle"; readonly error: string | null }
	/** `error` is why the last upload of `file` failed. */
	| { readonly status: "cropping"; readonly file: File; readonly error: string | null }
	| { readonly status: "uploading"; readonly file: File }
	/** The upload is done and the new background is being read: until then the page only knows the one it replaced. */
	| { readonly status: "refreshing" }
	| { readonly status: "confirmingDelete" }
	| { readonly status: "deleting" };

export type BackgroundEvent =
	| { readonly type: "filePicked"; readonly file: File }
	| { readonly type: "dismissed" }
	| { readonly type: "uploadStarted" }
	| { readonly type: "uploaded" }
	| { readonly type: "uploadFailed" }
	| { readonly type: "refreshed" }
	| { readonly type: "deleteRequested" }
	| { readonly type: "deleteStarted" }
	| { readonly type: "deleted" }
	| { readonly type: "deleteFailed" };

export const initialBackgroundState: BackgroundState = { error: null, status: "idle" };

const MAX_FILE_SIZE = BACKGROUND_MAX_FILE_SIZE_MB * 1024 * 1024;

/** An event that does not belong to the current state changes nothing, so a request that settles late is harmless. */
export function backgroundReducer(state: BackgroundState, event: BackgroundEvent): BackgroundState {
	switch (state.status) {
		case "idle":
			if (event.type === "filePicked") {
				const error = validateBackgroundFile(event.file);
				return error ? { error, status: "idle" } : { error: null, file: event.file, status: "cropping" };
			}
			return event.type === "deleteRequested" ? { status: "confirmingDelete" } : state;

		case "cropping":
			if (event.type === "uploadStarted") return { file: state.file, status: "uploading" };
			return event.type === "dismissed" ? initialBackgroundState : state;

		case "uploading":
			if (event.type === "uploaded") return { status: "refreshing" };
			return event.type === "uploadFailed"
				? { error: "Failed to upload background.", file: state.file, status: "cropping" }
				: state;

		case "refreshing":
			return event.type === "refreshed" ? initialBackgroundState : state;

		case "confirmingDelete":
			if (event.type === "deleteStarted") return { status: "deleting" };
			return event.type === "dismissed" ? initialBackgroundState : state;

		case "deleting":
			if (event.type === "deleted") return initialBackgroundState;
			return event.type === "deleteFailed" ? { status: "confirmingDelete" } : state;
	}
}

function validateBackgroundFile(file: File) {
	if (!Object.hasOwn(BACKGROUND_TYPES, file.type)) {
		return `Invalid file type. Supported: ${Object.values(BACKGROUND_TYPES).join(", ")}.`;
	}

	if (file.size > MAX_FILE_SIZE) {
		return `File too large. Maximum size is ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`;
	}

	return null;
}
