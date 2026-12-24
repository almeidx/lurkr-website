/**
 * What a section of the profile is doing. It does one thing at a time, so that what the page shows is what the server
 * kept last: `Work` names the things it can do.
 */
export type SectionWorkState<Work extends string> =
	| { readonly status: "idle" }
	/** `isEdited`: the user changed the field since the work started, and the result must not replace that. */
	| { readonly isEdited: boolean; readonly status: "working"; readonly work: Work }
	| { readonly message: string; readonly status: "failed" };

export type SectionWorkEvent<Work extends string> =
	| { readonly type: "started"; readonly work: Work }
	| { readonly type: "edited" }
	| { readonly type: "succeeded" }
	| { readonly message: string; readonly type: "failed" };

export const initialSectionWorkState = { status: "idle" } as const satisfies SectionWorkState<string>;

export function sectionWorkReducer<Work extends string>(
	state: SectionWorkState<Work>,
	event: SectionWorkEvent<Work>,
): SectionWorkState<Work> {
	const isWorking = state.status === "working";

	switch (event.type) {
		case "started":
			return isWorking ? state : { isEdited: false, status: "working", work: event.work };
		case "edited":
			if (isWorking) return state.isEdited ? state : { ...state, isEdited: true };
			return state.status === "failed" ? initialSectionWorkState : state;
		case "succeeded":
			return isWorking ? initialSectionWorkState : state;
		case "failed":
			return isWorking ? { message: event.message, status: "failed" } : state;
	}
}
