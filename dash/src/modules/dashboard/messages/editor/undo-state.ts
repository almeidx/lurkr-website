/** What an update to the editor does to the undo step before it. */
export type UndoState =
	// The next change starts a step, unless Lexical's history sees one more typed character
	| { readonly status: "idle"; readonly committed: Snapshot }
	// The last update typed or deleted one character: the next one that does the same, before `until`, can join it
	| TypedState
	// The running update has, so far, typed or deleted one character
	| (Keystroke & { readonly status: "typing"; readonly committed: Snapshot; readonly previous: TypedState | null })
	// The running update made any other change. It stays that: the projection runs again once the tokens are in place, and
	// a code completing looks like one character typed then
	| { readonly status: "editing"; readonly committed: Snapshot };

export type UndoEvent =
	/** The text was projected. `separate`: it is a change of its own, however small it looks. */
	| (Snapshot & { readonly type: "changed"; readonly restyled: boolean; readonly separate: boolean })
	| (Snapshot & { readonly type: "committed"; readonly until: number });

interface Snapshot {
	/** `null` without a collapsed selection. */
	readonly caret: number | null;
	readonly text: string;
}

interface Keystroke {
	readonly kind: "delete-after" | "delete-before" | "insert";
	readonly restyled: boolean;
}

type TypedState = Keystroke & { readonly status: "typed"; readonly committed: Snapshot; readonly until: number };

export function initialUndoState(committed: Snapshot): UndoState {
	return { committed, status: "idle" };
}

export function undoReducer(state: UndoState, event: UndoEvent): UndoState {
	const { committed } = state;

	switch (event.type) {
		case "changed": {
			if (state.status === "editing" || event.text === committed.text) return state;

			const kind = event.separate ? null : keystrokeKind(committed, event);
			if (!kind) return { committed, status: "editing" };

			const running = state.status === "typing" ? state : null;

			return {
				committed,
				kind,
				previous: state.status === "typed" ? state : (running?.previous ?? null),
				restyled: event.restyled || (running?.restyled ?? false),
				status: "typing",
			};
		}

		case "committed": {
			const { caret, text, until } = event;

			return state.status === "typing" && text !== committed.text
				? { committed: { caret, text }, kind: state.kind, restyled: state.restyled, status: "typed", until }
				: { committed: { caret, text }, status: "idle" };
		}
	}
}

/**
 * Whether the running update, which made the text `text`, has to be merged into the undo step before it. Lexical's
 * history merges two updates that each insert, or each delete, one character: it tells by the nodes they changed, so
 * one that also restyled, and the one after it, would each start an undo step.
 */
export function joinsUndoStep(state: UndoState, text: string, now: number): boolean {
	if (text === state.committed.text) return true;
	if (state.status !== "typing" || !state.previous) return false;

	const { kind, previous, restyled } = state;
	return (restyled || previous.restyled) && kind === previous.kind && now < previous.until;
}

function keystrokeKind(previous: Snapshot, next: Snapshot): Keystroke["kind"] | null {
	if (previous.caret === null || next.caret === null) return null;

	// A line break is a node of its own, which Lexical does not count as typing
	if (
		next.text.length === previous.text.length + 1 &&
		next.caret === previous.caret + 1 &&
		next.text[previous.caret] !== "\n" &&
		next.text ===
			previous.text.slice(0, previous.caret) + next.text[previous.caret] + previous.text.slice(previous.caret)
	) {
		return "insert";
	}

	if (next.text.length !== previous.text.length - 1 || previous.text[next.caret] === "\n") return null;

	if (
		next.caret === previous.caret - 1 &&
		next.text === previous.text.slice(0, next.caret) + previous.text.slice(previous.caret)
	) {
		return "delete-before";
	}

	return next.caret === previous.caret &&
		next.text === previous.text.slice(0, next.caret) + previous.text.slice(next.caret + 1)
		? "delete-after"
		: null;
}
