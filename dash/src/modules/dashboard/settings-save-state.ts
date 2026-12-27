import { evaluate } from "@tanstack/react-form";
import type { Snowflake } from "@/utils/snowflake.ts";

/** How the last save of a settings form went. */
export interface LastSave {
	readonly status: "failed" | "saved";
	/** `SavedSettings`', of the last save that went through: a failed one after it changes nothing about those roles. */
	readonly untrackedMentionedRoleIds: readonly Snowflake[];
	/** What the form holds for as long as nothing is edited after the save. */
	readonly values: object;
}

/** What the save button of a settings form says. No state has data of its own, so the status is all there is to it. */
export type SaveStatus = "idle" | "saving" | LastSave["status"];

/**
 * The state of the save button. An answer to a save is about the values that were saved, so it holds only while the form
 * has those: an edit ends it, and putting the same values back brings it back. The order of a list counts, as it does
 * for what a save sends: an item removed and picked again lands last, which is still an edit.
 */
export function saveStatus(form: SaveableForm, lastSave: LastSave | null): SaveStatus {
	if (form.isSubmitting) {
		return "saving";
	}

	return lastSave && evaluate(form.values, lastSave.values) ? lastSave.status : "idle";
}

interface SaveableForm {
	readonly isSubmitting: boolean;
	readonly values: object;
}
