import { check, forward, type InferOutput, object, picklist, pipe } from "valibot";
import { MAX_XP_ROLE_REWARD_LEVEL } from "@/lib/guild-config.ts";
import { levelForXp, MAX_XP, xpForLevel } from "@/lib/xp-curve.ts";
import type { XpUpdate } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import { coerceToInt } from "@/utils/schemas.ts";

/**
 * The edits a manager can make to a member: the bot's `/xp` and `/level` add, remove and set subcommands, with the range
 * of amounts each takes.
 */
export const MEMBER_EDITS = [
	{ amountLabel: "XP to add", kind: "add-xp", label: "Add XP", max: MAX_XP, min: 1 },
	{ amountLabel: "XP to remove", kind: "remove-xp", label: "Remove XP", max: MAX_XP, min: 1 },
	{ amountLabel: "New XP", kind: "set-xp", label: "Set XP", max: MAX_XP, min: 0 },
	{ amountLabel: "Levels to add", kind: "add-level", label: "Add levels", max: MAX_XP_ROLE_REWARD_LEVEL, min: 1 },
	{
		amountLabel: "Levels to remove",
		kind: "remove-level",
		label: "Remove levels",
		max: MAX_XP_ROLE_REWARD_LEVEL,
		min: 1,
	},
	{ amountLabel: "New level", kind: "set-level", label: "Set level", max: MAX_XP_ROLE_REWARD_LEVEL, min: 0 },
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

type Member = Pick<GetLevelsResponse["levels"][number], "level" | "xp">;
type XpCurve = GetLevelsResponse["xpCurve"];

export interface MemberEditPlan {
	/** The `xp` of the request that makes the edit. */
	readonly request: XpUpdate;
	/** What the member ends up with, if their XP is still what `planMemberEdit` was given. */
	readonly result: {
		/** Whether the edit asks for XP outside of what a member can have, so `xp` is the nearest limit. */
		readonly clamped: boolean;
		readonly level: number;
		readonly xp: number;
	};
}

/** The request for `edit` and the XP it asks for, before the limits. */
function xpChange({ amount, kind }: MemberEdit, member: Member, curve: XpCurve): { request: XpUpdate; target: number } {
	// As the bot does: the member is put at the first XP of the level, or at `MAX_XP` when the level needs more
	function startOfLevel(level: number) {
		const target = xpForLevel(curve, level);
		return { request: Math.min(target, MAX_XP), target };
	}

	switch (kind) {
		// Relative, so XP the member earns after `member` was loaded is kept
		case "add-xp":
			return { request: { increment: amount }, target: member.xp + amount };
		case "remove-xp":
			return { request: { decrement: amount }, target: member.xp - amount };
		case "set-xp":
			return { request: amount, target: amount };
		case "add-level":
			return startOfLevel(member.level + amount);
		case "remove-level":
			return startOfLevel(member.level - amount);
		case "set-level":
			return startOfLevel(amount);
	}
}

export function planMemberEdit(edit: MemberEdit, member: Member, curve: XpCurve): MemberEditPlan {
	const { request, target } = xpChange(edit, member, curve);
	// The API clamps an increment or a decrement to this range too
	const xp = Math.max(0, Math.min(target, MAX_XP));

	return { request, result: { clamped: xp !== target, level: levelForXp(curve, xp), xp } };
}
