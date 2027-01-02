import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
	initialRowActionState,
	type RowActionDialog,
	type RowActionEvent,
	rowActionReducer,
	type RowActionState,
} from "@/modules/profile/api-key-row-actions-state.ts";
import { type ApiKey, ApiKeyPermission } from "@/modules/profile/api-types.ts";
import {
	type CreateApiKeyEvent,
	createApiKeyReducer,
	initialCreateApiKeyState,
} from "@/modules/profile/create-api-key-state.ts";
import { type GuildAccessWrite, withGuildAccess } from "@/modules/profile/guild-access-state.ts";

const anyKeyId = fc.constantFrom("a", "b", "c");

describe("creating an API key", () => {
	const anyUserEvent = fc.constantFrom<CreateApiKeyEvent>({ type: "close" }, { type: "open" }, { type: "submit" });

	it("makes one key at a time and shows each until its dialog is closed", async () => {
		await fc.assert(
			fc.property(fc.array(fc.oneof(anyUserEvent, fc.constantFrom("answer", "failure"))), (steps) => {
				let state = initialCreateApiKeyState;
				let isRequested = false;
				let keys = 0;
				let shown: string | null = null;

				for (const step of steps) {
					if (step === "answer" || step === "failure") {
						if (!isRequested) continue;

						isRequested = false;
						if (step === "answer") shown = `key ${++keys}`;
						state = createApiKeyReducer(state, shown ? { key: shown, type: "created" } : { type: "failed" });
					} else {
						const next = createApiKeyReducer(state, step);
						if (isRequested) expect(next).toBe(state);
						if (step.type === "submit" && next !== state) isRequested = true;
						if (step.type === "close" && !isRequested) shown = null;
						state = next;
					}

					expect(state.status === "created" ? state.key : null).toBe(shown);
				}
			}),
		);
	});
});

describe("the dialog of an API key's action", () => {
	// A number is the close of the dialog that was opened that many dialogs ago, such as by a late answer
	const anyStep = fc.oneof(
		fc.nat(3),
		fc.constantFrom<RowActionEvent>({ type: "key-left" }, { type: "menu-opened" }),
		anyKeyId.map((keyId): RowActionEvent => ({ keyId, type: "menu-closed" })),
		fc.record({
			action: fc.constantFrom("delete" as const, "guild-access" as const),
			keyId: anyKeyId,
			type: fc.constant("action-chosen" as const),
		}),
	);

	it("is the one chosen last, and only closes for itself or when its key leaves", async () => {
		await fc.assert(
			fc.property(fc.array(anyStep), (steps) => {
				let state: RowActionState = initialRowActionState;
				let chosen: { action: string; keyId: string } | null = null;
				const dialogs: RowActionDialog[] = [];

				for (const step of steps) {
					const dialog = typeof step === "number" ? dialogs.at(-1 - step) : undefined;
					if (typeof step === "number" && !dialog) continue;

					const event = dialog ? ({ dialog, type: "dialog-closed" } as const) : (step as RowActionEvent);
					const next = rowActionReducer(state, event);

					if (event.type === "action-chosen") chosen = { action: event.action, keyId: event.keyId };
					if (event.type === "menu-opened" || event.type === "key-left") chosen = null;

					if (next.status === "dialog" && next !== state) {
						expect(next).toMatchObject(chosen!);
						expect(event).toEqual({ keyId: chosen!.keyId, type: "menu-closed" });
						dialogs.push(next);
					}

					if (dialog && dialog !== state) expect(next).toBe(state);
					state = next;
				}
			}),
		);
	});
});

describe("an API key's guild access", () => {
	const anyWrite = fc.record({ guildId: fc.constantFrom("1", "2", "3"), hasAccess: fc.boolean(), keyId: anyKeyId });

	function apiKey(id: string): ApiKey {
		return {
			createdAt: "2026-01-01T00:00:00.000Z",
			expiresAt: null,
			guildAccess: [],
			id,
			lastUsedAt: null,
			name: id,
			permission: ApiKeyPermission.Read,
		};
	}

	it("is what was written last to each key and server, also when a write is told twice", async () => {
		await fc.assert(
			fc.property(fc.array(fc.tuple(anyWrite, fc.boolean())), (writes) => {
				const access = new Map<string, boolean>();
				let keys = ["a", "b", "c"].map(apiKey);

				for (const [{ keyId, ...write }, isToldTwice] of writes) {
					const tell = (list: ApiKey[], saved: GuildAccessWrite) => withGuildAccess(list, keyId, saved);
					keys = isToldTwice ? tell(tell(keys, write), write) : tell(keys, write);
					access.set(`${keyId} ${write.guildId}`, write.hasAccess);
				}

				const held = keys.flatMap(({ guildAccess, id }) => guildAccess.map(({ guildId }) => `${id} ${guildId}`));
				const expected = [...access].filter(([, hasAccess]) => hasAccess).map(([name]) => name);
				expect(held.toSorted()).toEqual(expected.toSorted());
			}),
		);
	});
});
