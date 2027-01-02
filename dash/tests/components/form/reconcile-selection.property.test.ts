import { anyCharacterOf } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { expect, it } from "vitest";
import { reconcileSelection } from "@/components/form/reconcile-selection.ts";

const anyIds = fc.uniqueArray(anyCharacterOf("abcdefgh"));
const toOptions = (ids: readonly string[]) => ids.map((id) => ({ id }));

it("only takes away what was deselected, also among values that are no longer an option", async () => {
	await fc.assert(
		fc.property(
			anyIds,
			anyIds,
			anyIds,
			anyIds,
			fc.integer({ max: 8, min: 2 }),
			(ids, options, removed, picked, max) => {
				const left = ids.filter((id) => !removed.includes(id));
				const added = picked.filter((id) => options.includes(id) && !ids.includes(id));
				const result = reconcileSelection(toOptions(ids), [...left, ...added], toOptions(options), max);

				const isRefused = added.length > 0 && left.length + added.length > max;
				expect(result.map(({ id }) => id)).toEqual(isRefused ? ids : [...left, ...added]);
			},
		),
	);
});
