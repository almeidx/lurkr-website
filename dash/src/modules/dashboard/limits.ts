/**
 * Limits that are raised for premium servers. Each entry is the maximum for regular and premium servers.
 */
export const PREMIUM_LIMITS = {
	autoPublishChannels: { premium: 25, regular: 5 },
	autoRole: { premium: 25, regular: 5 },
	/** In minutes. */
	mentionCooldown: { premium: 24 * 60, regular: 6 * 60 },
	milestonesRoles: { premium: 10, regular: 5 },
	noRoleRewardRoles: { premium: 25, regular: 10 },
	noTopXpRoles: { premium: 25, regular: 10 },
	noXpRoles: { premium: 10, regular: 5 },
	xpChannels: { premium: 50, regular: 30 },
	xpDisallowedPrefixes: { premium: 25, regular: 10 },
	xpMultipliers: { premium: 25, regular: 5 },
	xpMultiplierTargets: { premium: 50, regular: 30 },
	xpRoleRewardRoles: { premium: 10, regular: 3 },
	xpRoleRewards: { premium: 100, regular: 50 },
} as const satisfies Record<string, { premium: number; regular: number }>;

export type PremiumLimit = keyof typeof PREMIUM_LIMITS;

export function limitFor(limit: PremiumLimit, premium: boolean): number {
	return PREMIUM_LIMITS[limit][premium ? "premium" : "regular"];
}

/**
 * @param unit - What is being counted, e.g. `"roles per level"`.
 */
export function limitLabel(limit: PremiumLimit, unit?: string) {
	const { premium, regular } = PREMIUM_LIMITS[limit];
	return `Max. ${regular}${unit ? ` ${unit}` : ""} - Max. ${premium} for Premium`;
}
