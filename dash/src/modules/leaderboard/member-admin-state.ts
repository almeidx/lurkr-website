/** What a manager is doing to a member of the leaderboard: one thing at a time. */
export type MemberAdminState =
	| { readonly status: "idle" }
	/** The dialog is open. */
	| { readonly status: "editing" }
	/** The dialog is open and stays so until the save is answered, so its outcome is seen and a refused edit is kept. */
	| { readonly status: "saving" }
	/** Until the leaderboard loaded again too, as the member keeps the level that was reset until then. */
	| { readonly status: "resetting" };

export interface MemberAdminEvent {
	readonly type: "close" | "open" | "reset" | "resetSettled" | "save" | "saved" | "saveFailed";
}

export const initialMemberAdminState: MemberAdminState = { status: "idle" };

export function memberAdminReducer(state: MemberAdminState, { type }: MemberAdminEvent): MemberAdminState {
	switch (type) {
		case "open":
			return state.status === "idle" ? { status: "editing" } : state;
		case "close":
			return state.status === "editing" ? { status: "idle" } : state;
		case "save":
			return state.status === "editing" ? { status: "saving" } : state;
		case "saveFailed":
			return state.status === "saving" ? { status: "editing" } : state;
		case "saved":
			return state.status === "saving" ? { status: "idle" } : state;
		case "reset":
			return state.status === "idle" ? { status: "resetting" } : state;
		case "resetSettled":
			return state.status === "resetting" ? { status: "idle" } : state;
	}
}
