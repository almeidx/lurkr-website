export const COLUMNS = 8;

export const FIRST: Position = { index: 0, section: 0 };

// With nothing typed, there is no text for left and right to move in
export const initialPickerState: PickerState = { position: FIRST, query: "", status: "grid" };

export function pickerReducer(state: PickerState, event: PickerEvent): PickerState {
	switch (event.type) {
		case "typed":
			return { position: FIRST, query: event.query, status: event.query === "" ? "grid" : "text" };

		case "moved":
			return state.status === "grid" && isSamePosition(state.position, event.position)
				? state
				: { ...state, position: event.position, status: "grid" };

		case "pointed":
			return isSamePosition(state.position, event.position) ? state : { ...state, position: event.position };
	}
}

/** Where an arrow key leads from `position`: `position` itself at the ends of the grid. */
export function move(sections: readonly GridSection[], position: Position, key: string): Position {
	const { index, section } = position;
	const count = sections[section]?.cells.length ?? 0;
	const previous = sections[section - 1]?.cells.length;
	const next = sections[section + 1]?.cells.length;
	const column = index % COLUMNS;

	switch (key) {
		case "ArrowRight":
			if (index + 1 < count) return { index: index + 1, section };
			return next === undefined ? position : { index: 0, section: section + 1 };

		case "ArrowLeft":
			if (index > 0) return { index: index - 1, section };
			return previous === undefined ? position : { index: previous - 1, section: section - 1 };

		case "ArrowDown":
			if (index + COLUMNS < count) return { index: index + COLUMNS, section };
			if (index - column + COLUMNS < count) return { index: count - 1, section };
			return next === undefined ? position : { index: Math.min(column, next - 1), section: section + 1 };

		default: {
			if (index >= COLUMNS) return { index: index - COLUMNS, section };
			if (previous === undefined) return position;

			const lastRow = previous - 1 - ((previous - 1) % COLUMNS);
			return { index: Math.min(lastRow + column, previous - 1), section: section - 1 };
		}
	}
}

function isSamePosition(a: Position, b: Position) {
	return a.index === b.index && a.section === b.section;
}

export interface Position {
	readonly index: number;
	readonly section: number;
}

export interface PickerState {
	readonly position: Position;
	readonly query: string;
	/** What left and right move in: the `text` that was typed, until up or down has gone into the `grid`. */
	readonly status: "grid" | "text";
}

export type PickerEvent =
	| { readonly position: Position; readonly type: "moved" }
	| { readonly position: Position; readonly type: "pointed" }
	| { readonly query: string; readonly type: "typed" };

interface GridSection {
	readonly cells: { readonly length: number };
}
