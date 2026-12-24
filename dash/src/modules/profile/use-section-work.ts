import { useRef, useState } from "react";
import {
	initialSectionWorkState,
	type SectionWorkEvent,
	sectionWorkReducer,
	type SectionWorkState,
} from "@/modules/profile/section-work-state.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/** Runs the work of a section of the profile, one thing at a time. */
export function useSectionWork<Work extends string>() {
	const [state, setState] = useState<SectionWorkState<Work>>(initialSectionWorkState);
	// What the events go by: a second press can come before React has rendered the first
	const latest = useRef(state);

	function dispatch(event: SectionWorkEvent<Work>) {
		latest.current = sectionWorkReducer(latest.current, event);
		setState(latest.current);
	}

	return {
		edited: () => dispatch({ type: "edited" }),
		error: state.status === "failed" ? state.message : null,
		/** Ends the work with the API's message, or else with `fallback`. */
		fail: (failure: unknown, fallback: string) =>
			dispatch({ message: extractErrorMessage(failure, fallback), type: "failed" }),
		/** Starts `work`, or returns `false` when something already runs. */
		start(work: Work) {
			const before = latest.current;
			dispatch({ type: "started", work });
			return latest.current !== before;
		},
		/** Ends the work, and returns whether the field was edited while it ran. */
		succeed() {
			const isEdited = latest.current.status === "working" && latest.current.isEdited;
			dispatch({ type: "succeeded" });
			return isEdited;
		},
		/** What runs, if anything does. */
		work: state.status === "working" ? state.work : null,
	};
}
