import { check, forward, type InferOutput, object, picklist, pipe } from "valibot";
import { MAX_XP } from "@/lib/xp-curve.ts";
import type { XpUpdate } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import { coerceToInt } from "@/utils/schemas.ts";

/** The edits a manager can make to a member, as the bot's `/xp` subcommands, with the amounts each takes. */
export const MEMBER_EDITS = [
	{ amountLabel: "XP to add", kind: "add-xp", label: "Add XP", max: MAX_XP, min: 1 },
	{ amountLabel: "XP to remove", kind: "remove-xp", label: "Remove XP", max: MAX_XP, min: 1 },
	{ amountLabel: "New XP", kind: "set-xp", label: "Set XP", max: MAX_XP, min: 0 },
] as const;

export type MemberEditKind = (typeof MEMBER_EDITS)[number]["kind"];

/** An edit as the dialog's inputs hold it. */
export interface MemberEditValues {
	amount: string;
	kind: MemberEditKind;
}

export function memberEditOf(kind: MemberEditKind) {
	return MEMBER_EDITS.find((edit) => edit.kind === kind)!;
}

export const memberEditSchema = pipe(
	object({
		amount: coerceToInt,
		kind: picklist(MEMBER_EDITS.map((edit) => edit.kind)),
	}),
	forward(
		check(
			({ amount, kind }) => amount >= memberEditOf(kind).min && amount <= memberEditOf(kind).max,
			({ input }) => {
				const { max, min } = memberEditOf(input.kind);
				return `Enter a whole number from ${min} to ${max.toLocaleString("en")}`;
			},
		),
		["amount"],
	),
);

export type MemberEdit = InferOutput<typeof memberEditSchema>;

type Member = Pick<GetLevelsResponse["levels"][number], "xp">;

export interface MemberEditPlan {
	/** The `xp` of the request that makes the edit. */
	readonly request: XpUpdate;
	/** What the member ends up with, if their XP is still what `planMemberEdit` was given. */
	readonly result: {
		/** Whether the edit asks for XP outside of what a member can have, so `xp` is the nearest limit. */
		readonly clamped: boolean;
		readonly xp: number;
	};
}

/** The request for `edit` and the XP it asks for, before the limits. */
function xpChange({ amount, kind }: MemberEdit, member: Member): { request: XpUpdate; target: number } {
	switch (kind) {
		// Relative, so XP the member earns after `member` was loaded is kept
		case "add-xp":
			return { request: { increment: amount }, target: member.xp + amount };
		case "remove-xp":
			return { request: { decrement: amount }, target: member.xp - amount };
		case "set-xp":
			return { request: amount, target: amount };
	}
}

export function planMemberEdit(edit: MemberEdit, member: Member): MemberEditPlan {
	const { request, target } = xpChange(edit, member);
	// The API clamps an increment or a decrement to this range too
	const xp = Math.max(0, Math.min(target, MAX_XP));

	return { request, result: { clamped: xp !== target, xp } };
}
