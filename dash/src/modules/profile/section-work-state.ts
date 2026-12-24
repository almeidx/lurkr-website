/**
 * What a section of the profile is doing. It runs one write at a time, so that what the page shows is what the server
 * kept last: `Write` names them. A read, which only fills the field, gives way to a write and to an edit.
 *
 * `task` tells one piece of work from the next: a read that gave way still answers, and must not end what replaced it.
 */
export type SectionWorkState<Write extends string> =
	| { readonly status: "idle" }
	| { readonly status: "reading"; readonly task: symbol }
	/** `isEdited`: the user changed the field since the write started, and what was saved must not replace that. */
	| { readonly isEdited: boolean; readonly status: "writing"; readonly task: symbol; readonly write: Write }
	| { readonly message: string; readonly status: "failed" };

export type SectionWorkEvent<Write extends string> =
	| { readonly task: symbol; readonly type: "readStarted" }
	| { readonly task: symbol; readonly type: "writeStarted"; readonly write: Write }
	| { readonly type: "edited" }
	| { readonly task: symbol; readonly type: "succeeded" }
	| { readonly message: string; readonly task: symbol; readonly type: "failed" };

export const initialSectionWorkState = { status: "idle" } as const satisfies SectionWorkState<string>;

export function sectionWorkReducer<Write extends string>(
	state: SectionWorkState<Write>,
	event: SectionWorkEvent<Write>,
): SectionWorkState<Write> {
	switch (event.type) {
		case "readStarted":
			return state.status === "reading" || state.status === "writing" ? state : { status: "reading", task: event.task };
		case "writeStarted":
			return state.status === "writing"
				? state
				: { isEdited: false, status: "writing", task: event.task, write: event.write };
		case "edited":
			if (state.status === "writing") return state.isEdited ? state : { ...state, isEdited: true };
			return state.status === "idle" ? state : initialSectionWorkState;
		case "succeeded":
			return isRunning(state, event.task) ? initialSectionWorkState : state;
		case "failed":
			return isRunning(state, event.task) ? { message: event.message, status: "failed" } : state;
	}
}

/** Whether the result of `task` may go in the field: not once the user changed it, nor once other work took over. */
export function mayFillField(state: SectionWorkState<string>, task: symbol) {
	return isRunning(state, task) && !(state.status === "writing" && state.isEdited);
}

function isRunning(state: SectionWorkState<string>, task: symbol) {
	return (state.status === "reading" || state.status === "writing") && state.task === task;
}
