interface Identified {
	readonly id: string;
}

/**
 * The values of a picker once its list reports `keys` as the selection. The values that stay keep their place and
 * the new ones follow, as they are submitted in the order they were picked in. A pick that would leave more than
 * `max` values is ignored, and returns `values` itself, unless `max` is 1: the pick then replaces the value. Taking
 * values away always works, also from more than `max`.
 */
export function reconcileSelection<Option extends Identified>(
	values: readonly Option[],
	keys: readonly (number | string)[],
	options: readonly Option[],
	max: number,
): readonly Option[] {
	const kept = values.filter(({ id }) => keys.includes(id));
	const added = keys
		.filter((key) => !values.some(({ id }) => id === key))
		.flatMap((key) => options.find(({ id }) => id === key) ?? []);

	if (added.length && kept.length + added.length > max) {
		return max === 1 ? added.slice(-1) : values;
	}

	return [...kept, ...added];
}
