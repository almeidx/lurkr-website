export type LurkrImportState =
	| { readonly status: "empty" }
	| { readonly status: "selected"; readonly file: File }
	// Nothing is selected, and the message says why
	| { readonly status: "rejected"; readonly message: string }
	| { readonly status: "uploading"; readonly file: File }
	| { readonly status: "done"; readonly count: number }
	// The file stays selected for a retry
	| { readonly status: "failed"; readonly message: string; readonly file: File };

export type LurkrImportEvent =
	// A drop of something other than a file has none
	| { readonly type: "pick"; readonly file: File | null }
	| { readonly type: "submit" }
	| { readonly type: "uploaded"; readonly count: number }
	| { readonly type: "uploadFailed"; readonly message: string };

export const initialLurkrImportState: LurkrImportState = { status: "empty" };

/** An event that does not apply to the state returns it unchanged. */
export function lurkrImportReducer(state: LurkrImportState, event: LurkrImportEvent): LurkrImportState {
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

				// Nothing is left to retry, but the reason of the failure stays on screen
				return state.status === "failed" ? { message: state.message, status: "rejected" } : state;
			}

			// A pick replaces the selection and the last outcome, even when it is refused
			if (event.file.type !== "application/json") {
				return { message: "Please select a JSON file.", status: "rejected" };
			}

			return { file: event.file, status: "selected" };
		}

		case "submit":
			return state.status === "selected" || state.status === "failed"
				? { file: state.file, status: "uploading" }
				: state;

		case "uploaded":
			return state.status === "uploading" ? { count: event.count, status: "done" } : state;

		case "uploadFailed":
			return state.status === "uploading" ? { file: state.file, message: event.message, status: "failed" } : state;
	}
}
