import type { ApiKeyAction } from "@/modules/profile/api-key-actions.ts";

/** The one action being taken on a row of the API keys table: its dialog opens once the menu it was chosen from is gone. */
export type RowActionState =
	| { readonly status: "idle" }
	| { readonly action: ApiKeyAction; readonly keyId: string; readonly status: "closing-menu" }
	| RowActionDialog;

export interface RowActionDialog {
	readonly action: ApiKeyAction;
	readonly keyId: string;
	readonly status: "dialog";
}

export type RowActionEvent =
	| { readonly type: "menu-opened" }
	| { readonly action: ApiKeyAction; readonly keyId: string; readonly type: "action-chosen" }
	| { readonly keyId: string; readonly type: "menu-closed" }
	| { readonly dialog: RowActionDialog; readonly type: "dialog-closed" }
	| { readonly type: "key-left" };

export const initialRowActionState: RowActionState = { status: "idle" };

export function rowActionReducer(state: RowActionState, event: RowActionEvent): RowActionState {
	switch (event.type) {
		case "action-chosen":
			return { action: event.action, keyId: event.keyId, status: "closing-menu" };
		case "menu-closed":
			return state.status === "closing-menu" && state.keyId === event.keyId ? { ...state, status: "dialog" } : state;
		case "menu-opened":
			// Another menu was opened while the first one was closing: the dialog would open on top of it
			return state.status === "closing-menu" ? initialRowActionState : state;
		case "dialog-closed":
			// A delete that finishes after its dialog was cancelled must not close another key's dialog
			return state === event.dialog ? initialRowActionState : state;
		case "key-left":
			return initialRowActionState;
	}
}
