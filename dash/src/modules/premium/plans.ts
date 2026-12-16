import lurkrFreeImg from "@/assets/premium-plans/lurkr-free.webp";
import lurkrMaxImg from "@/assets/premium-plans/lurkr-max.webp";
import lurkrUltimateImg from "@/assets/premium-plans/lurkr-ultimate.webp";
import { PremiumTier } from "@/modules/session/api-types.ts";

const FREE: Plan = {
	buttonText: "Stay Free",
	funny: "Buys you groceries…",
	img: lurkrFreeImg,
	key: "free",
	label: "Free",
	perks: ["All features included", "Standard configuration limits", "Community support"],
	price: 0,
	tier: PremiumTier.None,
};

const MAX: Plan = {
	buttonText: "Get Max",
	funny: "Kisses you goodnight…",
	gradient: {
		background: "bg-linear-to-br from-[#aad6c6] via-[#fa9079] to-[#74da9c]",
		text: "text-gradient-lurkr-max",
	},
	img: lurkrMaxImg,
	key: "max",
	label: "Max",
	perks: ["No tips on /level command", "Patreon role in support server", "Premium support"],
	price: 1,
	tier: PremiumTier.Basic,
};

const ULTIMATE: Plan = {
	buttonText: "Support Us",
	funny: "Helps you pay taxes…",
	gradient: {
		background: "bg-linear-to-br from-[#a2fbec] via-[#f985ff] to-[#4d54fe]",
		text: "text-gradient-lurkr-ultimate",
	},
	img: lurkrUltimateImg,
	isPopular: true,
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

/** The plans as their cards line up, with the popular one in the middle. */
export const PLAN_CARDS: readonly Plan[] = [FREE, ULTIMATE, MAX];

export interface Plan {
	readonly buttonText: string;
	/** What the plan does not do for you. */
	readonly funny: string;
	/** The colours of a plan bought on Patreon. The free plan has none, and is told apart by that. */
	readonly gradient?: { readonly background: string; readonly text: string };
	readonly img: string;
	readonly isPopular?: boolean;
	/** The plan's field of a comparison row. */
	readonly key: "free" | "max" | "ultimate";
	/** The plan's name after "Lurkr". */
	readonly label: string;
	readonly perks: readonly string[];
	/** In dollars a month. */
	readonly price: number;
	/** What the API calls the plan. */
	readonly tier: PremiumTier;
}
