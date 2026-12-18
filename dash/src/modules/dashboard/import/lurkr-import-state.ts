export type LurkrImportState =
	| { status: "empty" }
	| { status: "selected"; file: File }
	| { status: "rejected"; message: string }
	| { status: "uploading"; file: File }
	| { status: "done"; count: number }
	// The file stays selected for a retry, until the picker is emptied
	| { status: "failed"; message: string; file: File | null };

export type LurkrImportEvent =
	| { type: "pick"; file: File | null }
	| { type: "submit" }
	| { type: "uploaded"; count: number }
	| { type: "uploadFailed"; message: string };

export const initialLurkrImportState: LurkrImportState = { status: "empty" };

/** An event that does not apply to the state returns it unchanged. */
export function lurkrImportTransition(state: LurkrImportState, event: LurkrImportEvent): LurkrImportState {
	switch (event.type) {
		case "pick": {
			// The running upload keeps its file, and its outcome is still to be shown
			if (state.status === "uploading") {
				return state;
			}

			if (!event.file) {
				if (state.status === "selected") {
					return { status: "empty" };
				}

				return state.status === "failed" ? { ...state, file: null } : state;
			}

			// A pick replaces the selection and the last outcome, even when it is refused
			if (event.file.type !== "application/json") {
				return { message: "Please select a JSON file.", status: "rejected" };
			}

			return { file: event.file, status: "selected" };
		}

		case "submit": {
			const file = selectedFile(state);
			return file && state.status !== "uploading" ? { file, status: "uploading" } : state;
		}

		case "uploaded":
			return state.status === "uploading" ? { count: event.count, status: "done" } : state;

		case "uploadFailed":
			return state.status === "uploading" ? { file: state.file, message: event.message, status: "failed" } : state;
	}
}

/** The file the section shows as selected: the one an import uploads, or is uploading. */
export function selectedFile(state: LurkrImportState): File | null {
	return state.status === "selected" || state.status === "uploading" || state.status === "failed" ? state.file : null;
}
