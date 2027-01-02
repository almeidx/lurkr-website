import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	initialLurkrImportState,
	type LurkrImportEvent,
	lurkrImportReducer,
} from "@/modules/dashboard/import/lurkr-import-state.ts";

const anyEvent: fc.Arbitrary<LurkrImportEvent> = fc.oneof(
	fc.record({
		file: fc.constantFrom("application/json", "image/png", "").map((type) => new File(["{}"], "backup", { type })),
		type: fc.constant("pick" as const),
	}),
	fc.constant({ type: "submit" as const }),
	fc.record({ count: fc.nat(), type: fc.constant("uploaded" as const) }),
	fc.record({ message: fc.string(), type: fc.constant("uploadFailed" as const) }),
);

it("uploads the file that was picked last, once at a time, and nothing after a refused pick", async () => {
	await fc.assert(
		fc.property(fc.array(anyEvent), (events) => {
			let state = initialLurkrImportState;
			// What the page offers to upload
			let picked: File | null = null;
			let uploading: File | null = null;

			for (const event of events) {
				const next = lurkrImportReducer(state, event);

				if (event.type === "pick" && !uploading) picked = event.file.type === "application/json" ? event.file : null;
				if (event.type === "submit") uploading ??= picked;
				if (event.type === "uploaded" && uploading) picked = null;
				if (event.type === "uploaded" || event.type === "uploadFailed") uploading = null;

				expect(next.status === "uploading" ? next.file : null).toBe(uploading);
				expect("file" in next ? next.file : null).toBe(picked);
				state = next;
			}
		}),
	);
});
