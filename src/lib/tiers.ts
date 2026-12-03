export type Tier = {
	id: string;
	name: string;
	/** Deposited value, in USD, at which this tier starts. */
	at: number;
};

export const TIERS: Tier[] = [
	{ id: "novice", name: "Novice", at: 0 },
	{ id: "adept", name: "Adept", at: 1_000 },
	{ id: "expert", name: "Expert", at: 10_000 },
	{ id: "master", name: "Master", at: 50_000 },
	{ id: "legend", name: "Legend", at: 250_000 },
];

export type TierProgress = {
	tier: Tier;
	/** The tier above, or null at the top of the ladder. */
	next: Tier | null;
	/** Still needed to reach `next`, in USD. Zero at the top. */
	toNext: number;
	/** Position inside the current step, 0 to 1. One at the top. */
	ratio: number;
};

export function tierAt(deposited: number): TierProgress {
	const value = Number.isFinite(deposited) && deposited > 0 ? deposited : 0;

	let index = 0;
	for (let i = TIERS.length - 1; i >= 0; i--) {
		if (value >= TIERS[i].at) {
			index = i;
			break;
		}
	}

	const tier = TIERS[index];
	const next = TIERS[index + 1] ?? null;
	if (!next) return { tier, next: null, toNext: 0, ratio: 1 };

	const span = next.at - tier.at;
	const done = value - tier.at;
	return {
		tier,
		next,
		toNext: Math.max(0, next.at - value),
		ratio: span > 0 ? Math.min(1, Math.max(0, done / span)) : 0,
	};
}
