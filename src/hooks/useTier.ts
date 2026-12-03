import { useEffect, useState } from "react";
import { tierAt, type TierProgress } from "../lib/tiers.ts";

export type TierState = {
	/** Deposited value behind the tier, in USD. Null while unknown. */
	deposited: number | null;
	progress: TierProgress;
	loading: boolean;
};

/**
 * Stand-in for the deposited total the protocol will report.
 *
 * Everything below this line is the only fake part of the feature: swap this
 * one function for the real read and the bar starts showing live numbers.
 * Derived from the address so different wallets land on different tiers.
 */
function mockDeposited(address: string): number {
	let hash = 0;
	for (let i = 0; i < address.length; i++) {
		hash = (hash * 31 + address.charCodeAt(i)) >>> 0;
	}
	return Math.round((hash % 120_000) / 10) * 10;
}

export function useTier(address: string | null): TierState {
	const [deposited, setDeposited] = useState<number | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!address) {
			setDeposited(null);
			setLoading(false);
			return;
		}

		let alive = true;
		setLoading(true);

		const timer = setTimeout(() => {
			if (!alive) return;
			setDeposited(mockDeposited(address));
			setLoading(false);
		}, 400);

		return () => {
			alive = false;
			clearTimeout(timer);
		};
	}, [address]);

	return { deposited, progress: tierAt(deposited ?? 0), loading };
}
