import { describe, expect, it } from "vitest";
import {
	initialRowActionState,
	type RowActionDialog,
	type RowActionEvent,
	rowActionReducer,
	type RowActionState,
} from "@/modules/profile/api-key-row-actions-state.ts";

function run(events: readonly RowActionEvent[], from: RowActionState = initialRowActionState) {
	return events.reduce(rowActionReducer, from);
}

const choose = (keyId: string): RowActionEvent => ({ action: "delete", keyId, type: "action-chosen" });
const menuClosed = (keyId: string): RowActionEvent => ({ keyId, type: "menu-closed" });

describe("rowActionReducer", () => {
	it("opens no dialog over a menu that was opened while the first one was closing", () => {
		expect(run([choose("a"), { type: "menu-opened" }, menuClosed("a")])).toEqual({ status: "idle" });
	});

	it("opens the dialog of the row that was chosen last", () => {
		expect(run([choose("a"), { type: "menu-opened" }, choose("b"), menuClosed("a")]).status).toBe("closing-menu");
		expect(run([choose("a"), { type: "menu-opened" }, choose("b"), menuClosed("a"), menuClosed("b")])).toEqual({
			action: "delete",
			keyId: "b",
			status: "dialog",
		});
	});

	it("keeps another key's dialog open when a delete finishes after its own was cancelled", () => {
		const first = run([choose("a"), menuClosed("a")]) as RowActionDialog;
		const second = run([{ dialog: first, type: "dialog-closed" }, choose("b"), menuClosed("b")], first);

		expect(run([{ dialog: first, type: "dialog-closed" }], second)).toBe(second);
	});

	it("does not open a dialog once the key has left the list", () => {
		expect(run([choose("a"), { type: "key-left" }, menuClosed("a")])).toEqual({ status: "idle" });
	});
});
