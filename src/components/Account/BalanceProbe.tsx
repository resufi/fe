import { useEffect } from "react";
import { useProtocol } from "../../hooks/useProtocol.ts";
import { valueDecimals } from "../../lib/evm.ts";
import type { Pool } from "../../lib/pools.ts";
import type { Prices } from "../../lib/prices.ts";

/** USD for one unit of what the pool reports positions in; null when unknown. */
function usdPerUnit(pool: Pool, rate: number | null, prices: Prices): number | null {
	if (pool.unit === "USD") return 1;
	if (pool.asset === "tsUSDe") return prices.tsUSDe ?? null;
	if (pool.asset === "tsTON") return prices.TON ? prices.TON * (rate ?? 1) : null;
	if (pool.asset === "JitoSOL") return prices.JitoSOL ?? null;
	return null;
}

/**
 * Reads the connected wallet's positions in one pool and reports their USD
 * value. Renders nothing: one is mounted per pool the account can hold.
 */
export function BalanceProbe({
	pool,
	solana,
	evm,
	prices,
	onValue,
}: {
	pool: Pool;
	solana: string | null;
	evm: string | null;
	prices: Prices;
	onValue: (poolId: string, usd: number | null) => void;
}) {
	const { data } = useProtocol(pool, solana, evm);

	const wallet = data?.wallet;
	const units = wallet
		? wallet.positions.reduce((s, p) => s + Number(p.valueNow), 0) / 10 ** valueDecimals(pool)
		: null;
	const price = data ? usdPerUnit(pool, data.rate, prices) : null;
	const usd = units === null ? null : units === 0 ? 0 : price === null ? null : units * price;

	useEffect(() => {
		onValue(pool.id, usd);
	}, [pool.id, usd, onValue]);

	useEffect(() => () => onValue(pool.id, null), [pool.id, onValue]);

	return null;
}
