import { describe, expect, it } from "vitest";
import { levelingExportState } from "@/modules/dashboard/danger/leveling-export-state.ts";

const found = { data: { url: "https://example.com/export.json" }, status: "found" } as const;
const none = { status: "none" } as const;
const unreadable = { status: "unreadable" } as const;

describe("levelingExportState", () => {
	it.each([found, none, unreadable])(
		"offers nothing while the leveling system is off, with the export $status",
		(levelingExport) => {
			expect(levelingExportState(false, levelingExport, false)).toEqual({ status: "disabled" });
			expect(levelingExportState(false, levelingExport, true)).toEqual({ status: "disabled" });
		},
	);

	it("offers an export that was found, even before its creation has settled", () => {
		const ready = { status: "ready", url: found.data.url };

		expect(levelingExportState(true, found, false)).toEqual(ready);
		expect(levelingExportState(true, found, true)).toEqual(ready);
	});

	it("tells an export that could not be read from none, until another is being created", () => {
		expect(levelingExportState(true, none, false)).toEqual({ status: "none" });
		expect(levelingExportState(true, unreadable, false)).toEqual({ status: "unreadable" });
		expect(levelingExportState(true, none, true)).toEqual({ status: "creating" });
		expect(levelingExportState(true, unreadable, true)).toEqual({ status: "creating" });
	});
});
