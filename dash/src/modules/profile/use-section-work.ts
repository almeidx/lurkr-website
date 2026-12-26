import { useRef, useState } from "react";
import {
	initialSectionWorkState,
	mayFillField,
	type SectionWorkEvent,
	sectionWorkReducer,
	type SectionWorkState,
} from "@/modules/profile/section-work-state.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/** Runs the work of a section of the profile, one write at a time. */
export function useSectionWork<Write extends string>() {
	const [state, setState] = useState<SectionWorkState<Write>>(initialSectionWorkState);
	// What the events go by: a second press can come before React has rendered the first
	const latest = useRef(state);

	/** Returns whether the event applied. */
	function dispatch(event: SectionWorkEvent<Write>) {
		const before = latest.current;
		latest.current = sectionWorkReducer(before, event);
		setState(latest.current);
		return latest.current !== before;
	}

	return {
		/** Ends `task`, and returns whether its result may go in the field. */
		claimField(task: symbol) {
			const mayFill = mayFillField(latest.current, task);
			dispatch({ task, type: "succeeded" });
			return mayFill;
		},
		edited: () => dispatch({ type: "edited" }),
		error: state.status === "failed" ? state.message : null,
		/** Ends `task` with the API's message, or else with `fallback`. */
		fail: (task: symbol, failure: unknown, fallback: string) =>
			dispatch({ message: extractErrorMessage(failure, fallback), task, type: "failed" }),
		isReading: state.status === "reading",
		/** Starts a read and returns its task, or `null` when something already runs. */
		startRead() {
			const task = Symbol("read");
			return dispatch({ task, type: "readStarted" }) ? task : null;
		},
		/** Starts `write` and returns its task, or `null` when another write runs. */
		startWrite(write: Write) {
			const task = Symbol(write);
			return dispatch({ task, type: "writeStarted", write }) ? task : null;
		},
		/** The write that runs, if one does. */
		write: state.status === "writing" ? state.write : null,
	};
}
