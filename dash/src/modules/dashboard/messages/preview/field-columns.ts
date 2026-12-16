const FIELDS_PER_ROW = 3;
const FIELD_COLUMNS = 12;

// Discord puts inline fields that follow each other three to a row, and the ones of the last row share its width
export function fieldColumns(fields: readonly { readonly inline?: boolean }[]): string[] {
	const columns: string[] = [];

	for (let start = 0; start < fields.length;) {
		let end = start;
		while (fields[end]?.inline) end++;

		// A field that is not inline has a row to itself, as a run of one does
		const run = Math.max(end - start, 1);
		const lastRow = run % FIELDS_PER_ROW || FIELDS_PER_ROW;

		for (let index = 0; index < run; index++) {
			const span = FIELD_COLUMNS / (index < run - lastRow ? FIELDS_PER_ROW : lastRow);
			const column = (index % FIELDS_PER_ROW) * span + 1;
			columns.push(`${column} / ${column + span}`);
		}

		start += run;
	}

	return columns;
}
