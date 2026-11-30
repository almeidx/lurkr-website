export function formValues(form: FormData) {
	const values: Record<string, string> = {};

	for (const [name, value] of form) {
		if (typeof value === "string") {
			values[name] = value;
		}
	}

	return values;
}
