import { describe, expect, it } from "vitest";
import {
	initialLurkrImportState,
	type LurkrImportEvent,
	lurkrImportReducer,
	type LurkrImportState,
} from "@/modules/dashboard/import/lurkr-import-state.ts";

const backup = new File(["{}"], "backup.json", { type: "application/json" });
const otherBackup = new File(["{}"], "other.json", { type: "application/json" });
const image = new File([""], "levels.png", { type: "image/png" });

function run(state: LurkrImportState, ...events: LurkrImportEvent[]) {
	return events.reduce(lurkrImportReducer, state);
}

describe("lurkrImportReducer", () => {
	it("drops the selected backup when the next pick is not a JSON file", () => {
		const rejected = run(initialLurkrImportState, { file: backup, type: "pick" }, { file: image, type: "pick" });

		expect(rejected).toEqual({ message: "Please select a JSON file.", status: "rejected" });
		expect(lurkrImportReducer(rejected, { type: "submit" })).toBe(rejected);
	});

	it("uploads the selected backup and reports how many users it held", () => {
		const uploading = run(initialLurkrImportState, { file: backup, type: "pick" }, { type: "submit" });

		expect(uploading).toEqual({ file: backup, status: "uploading" });
		expect(lurkrImportReducer(uploading, { count: 42, type: "uploaded" })).toEqual({ count: 42, status: "done" });
	});

	it("ignores a pick or another submit while a backup is uploading", () => {
		const uploading: LurkrImportState = { file: backup, status: "uploading" };

		expect(lurkrImportReducer(uploading, { file: otherBackup, type: "pick" })).toBe(uploading);
		expect(lurkrImportReducer(uploading, { file: image, type: "pick" })).toBe(uploading);
		expect(lurkrImportReducer(uploading, { file: null, type: "pick" })).toBe(uploading);
		expect(lurkrImportReducer(uploading, { type: "submit" })).toBe(uploading);
	});

	it("keeps the backup selected after a failed upload, so it can be retried", () => {
		const failed = run({ file: backup, status: "uploading" }, { message: "Rate limited.", type: "uploadFailed" });

		expect(failed).toEqual({ file: backup, message: "Rate limited.", status: "failed" });
		expect(lurkrImportReducer(failed, { type: "submit" })).toEqual({ file: backup, status: "uploading" });
	});

	it.each<LurkrImportState>([
		{ count: 42, status: "done" },
		{ file: backup, message: "Rate limited.", status: "failed" },
	])("replaces the outcome of a $status upload with a new pick", (outcome) => {
		expect(lurkrImportReducer(outcome, { file: otherBackup, type: "pick" })).toEqual({
			file: otherBackup,
			status: "selected",
		});
		expect(lurkrImportReducer(outcome, { file: image, type: "pick" })).toEqual({
			message: "Please select a JSON file.",
			status: "rejected",
		});
	});

	it("leaves nothing to retry, but the reason, after a drop without a file", () => {
		const emptied = run({ file: backup, message: "Rate limited.", status: "failed" }, { file: null, type: "pick" });

		expect(emptied).toEqual({ message: "Rate limited.", status: "rejected" });
		expect(lurkrImportReducer(emptied, { type: "submit" })).toBe(emptied);
	});
});
