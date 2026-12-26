import { describe, expect, it } from "vitest";
import { type LastSave, saveStatus } from "@/modules/dashboard/settings-save-state.ts";

const VALUES = { inactive: {}, roles: ["1", "2"], vanity: "lurkr" };

function lastSave(status: LastSave["status"]): LastSave {
	return { status, untrackedMentionedRoleIds: [], values: VALUES };
}

function form(values: object, isSubmitting = false) {
	return { isSubmitting, values };
}

describe("saveStatus", () => {
	it.each(["saved", "failed"] as const)("says %s only while the form holds what the save was about", (status) => {
		expect(saveStatus(form(VALUES), lastSave(status))).toBe(status);
		expect(saveStatus(form({ ...VALUES, roles: ["1"] }), lastSave(status))).toBe("idle");
	});

	it("knows the saved values from equal ones, which an undo or a refetch puts in other objects", () => {
		expect(saveStatus(form(structuredClone(VALUES)), lastSave("saved"))).toBe("saved");
	});

	it("says saving during a retry, whatever the last save did", () => {
		expect(saveStatus(form(VALUES, true), lastSave("failed"))).toBe("saving");
	});
});
