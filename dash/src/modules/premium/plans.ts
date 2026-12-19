import { PremiumTier } from "@/modules/session/api-types.ts";

const FREE: Plan = {
	buttonText: "Stay Free",
	funny: "Buys you groceries…",
	key: "free",
	label: "Free",
	perks: ["All features included", "Standard configuration limits", "Community support"],
	price: 0,
	tier: PremiumTier.None,
};

const MAX: Plan = {
	buttonText: "Get Max",
	funny: "Kisses you goodnight…",
	key: "max",
	label: "Max",
	perks: ["No tips on /level command", "Patreon role in support server", "Premium support"],
	price: 1,
	tier: PremiumTier.Basic,
};

const ULTIMATE: Plan = {
	buttonText: "Get Ultimate",
	funny: "Helps you pay taxes…",
	key: "ultimate",
	label: "Ultimate",
	perks: ["Increased limits for a whole server", "Everything from Lurkr Max", "Directly support development!"],
	price: 5,
	tier: PremiumTier.Guild,
};

/** The plan of each tier, from the least to the most: the order of the comparison's columns. */
export const PLANS: Readonly<Record<PremiumTier, Plan>> = {
	[PremiumTier.None]: FREE,
	[PremiumTier.Basic]: MAX,
	[PremiumTier.Guild]: ULTIMATE,
};

/** The plans from the least to the most, as their cards line up. */
export const PLAN_CARDS: readonly Plan[] = Object.values(PLANS);

export interface Plan {
	readonly buttonText: string;
	/** What the plan does not do for you. */
	readonly funny: string;
	/** The plan's field of a comparison row, and the name of its palette. */
	readonly key: "free" | "max" | "ultimate";
	/** The plan's name after "Lurkr". */
	readonly label: string;
	readonly perks: readonly string[];
	/** In dollars a month. The plans with a price are bought on Patreon. */
	readonly price: number;
	/** What the API calls the plan. */
	readonly tier: PremiumTier;
}
