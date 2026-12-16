/** What can be done with an API key from its row, in the order of the row's menu. */
export const API_KEY_ACTIONS = [
	{ id: "guild-access", label: "Guild access" },
	{ id: "delete", label: "Delete", variant: "danger" },
] as const;

export type ApiKeyAction = (typeof API_KEY_ACTIONS)[number]["id"];
