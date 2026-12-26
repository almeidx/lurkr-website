import { describe, expect, it } from "vitest";
import { levelingExportState } from "@/modules/dashboard/danger/leveling-export-state.ts";

const found = { url: "https://example.com/export.json" };

describe("levelingExportState", () => {
	it.each([found, null, "unreadable"] as const)(
		"offers nothing while the leveling system is off, with the export %j",
		(levelingExport) => {
			expect(levelingExportState(false, levelingExport, false)).toEqual({ status: "disabled" });
			expect(levelingExportState(false, levelingExport, true)).toEqual({ status: "disabled" });
		},
	);

	it("offers an export that was found, even before its creation has settled", () => {
		const ready = { status: "ready", url: found.url };

		expect(levelingExportState(true, found, false)).toEqual(ready);
		expect(levelingExportState(true, found, true)).toEqual(ready);
	});

	it("tells an export that could not be read from none, until another is being created", () => {
		expect(levelingExportState(true, null, false)).toEqual({ status: "none" });
		expect(levelingExportState(true, "unreadable", false)).toEqual({ status: "unreadable" });
		expect(levelingExportState(true, null, true)).toEqual({ status: "creating" });
		expect(levelingExportState(true, "unreadable", true)).toEqual({ status: "creating" });
	});
});
