import { lazy, Suspense, useEffect, useState } from "react";
import { useTonAddress } from "@tonconnect/ui-react";
import { useSolanaWallet } from "../../hooks/useSolanaWallet.ts";
import { useEvmWallet } from "../../hooks/useEvmWallet.ts";
import { useTier } from "../../hooks/useTier.ts";
import { evmChain, EVM_CHAINS, valueDecimals } from "../../lib/evm.ts";
import { POOLS, loadPool, type Pool } from "../../lib/pools.ts";
import { useProtocol } from "../../hooks/useProtocol.ts";
import tour from "../TourButton/TourButton.module.css";
import chip from "../PoolControls/PoolControls.module.css";
import { shortAddress } from "../../lib/format.ts";
import { Logo } from "../Logo/Logo.tsx";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle.tsx";
import { TierBar } from "../TierBar/TierBar.tsx";
import { PointsPanel } from "../PointsPanel/PointsPanel.tsx";
import { Footer } from "../Footer/Footer.tsx";
import app from "../../App.module.css";
import css from "./Account.module.css";

import { PalettePicker } from "./PalettePicker.tsx";
import { ChartsSkeleton } from "../Charts/ChartsSkeleton.tsx";

const PoolCharts = lazy(() =>
	import("../Charts/PoolCharts.tsx").then((m) => ({ default: m.PoolCharts })),
);

const PositionsChart = lazy(() =>
	import("../Charts/PositionsChart.tsx").then((m) => ({ default: m.PositionsChart })),
);

export function AccountPage() {
	const ton = useTonAddress() || null;
	const solana = useSolanaWallet();
	const [pool, setPool] = useState<Pool>(() => {
		const saved = loadPool();
		return saved.deployed ? saved : (POOLS.find((p) => p.deployed) ?? saved);
	});
	const evm = useEvmWallet(EVM_CHAINS[pool.chain] ?? evmChain("base"));
	const { data } = useProtocol(
		pool,
		pool.chain === "solana" ? solana.address : null,
		pool.chain in EVM_CHAINS ? evm.address : null,
	);

	const wallets = [
		{ id: "ton", name: "TON", address: ton },
		{ id: "solana", name: "Solana", address: solana.address },
		{ id: "evm", name: "EVM", address: evm.address },
	];
	const primary = wallets.find((w) => w.address)?.address ?? null;
	const tier = useTier(primary);

	useEffect(() => {
		document.title = "Account — Resu";
		window.scrollTo(0, 0);
		return () => {
			document.title = "Resu — choose your risk on any asset";
		};
	}, []);

	return (
		<div className={app.page}>
			<header className={app.topbar}>
				<a className={`${app.brand} ${css.home}`} href="#/" aria-label="Resu app">
					<Logo />
					<span className={app.brandName}>Resu</span>
				</a>
				<span className={app.actions}>
					<ThemeToggle />
					<a className={tour.button} href="#/" aria-label="Back to app">
						<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
							<path
								d="M19 12H5.5M11 6l-6 6 6 6"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.8"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
					</a>
				</span>
			</header>

			<h1 className={css.title}>Account</h1>
			<p className={css.sub}>
				{primary ? (
					<>
						Signed in as <code className="num">{shortAddress(primary)}</code>
					</>
				) : (
					"Connect a wallet in the app to see your tier, positions and points."
				)}
			</p>

			<div className={css.grid}>
				<section className={`${css.card} ${css.tier}`}>
					<TierBar state={tier} />
				</section>

				<section className={css.card}>
					<h2 className={css.cardTitle}>Wallets</h2>
					<ul className={css.wallets}>
						{wallets.map((w) => (
							<li key={w.id} className={css.wallet}>
								<span>{w.name}</span>
								{w.address ? (
									<code className={`${css.addr} num`} title={w.address}>
										{shortAddress(w.address)}
									</code>
								) : (
									<span className={css.none}>Not connected</span>
								)}
							</li>
						))}
					</ul>
				</section>

				<section className={`${css.card} ${css.wide}`}>
					<h2 className={css.cardTitle}>Positions</h2>
					<Suspense fallback={null}>
						<PositionsChart
							addresses={wallets.flatMap((w) => (w.address ? [w.address] : []))}
						/>
					</Suspense>
				</section>

				<section className={`${css.wide} ${css.poolSection}`}>
					<div className={css.poolHead}>
						<h2 className={css.cardTitle}>Pools</h2>
						<div className={css.pools} role="radiogroup" aria-label="Pool">
							{POOLS.filter((p) => p.deployed).map((p) => (
								<button
									key={p.id}
									type="button"
									role="radio"
									aria-checked={p.id === pool.id}
									className={`${chip.block} ${p.id === pool.id ? chip.on : ""}`}
									onClick={() => setPool(p)}
								>
									{p.label}
								</button>
							))}
						</div>
					</div>
					<PalettePicker />
					{data ? (
						<Suspense fallback={<ChartsSkeleton />}>
							<PoolCharts
								key={pool.id}
								pool={pool}
								data={data}
								decimals={valueDecimals(pool)}
								asset={pool.kind === "coupon" ? pool.unit : pool.asset}
							/>
						</Suspense>
					) : (
						<ChartsSkeleton />
					)}
				</section>

				<section className={`${css.card} ${css.wide}`}>
					<PointsPanel address={primary} />
				</section>
			</div>

			<Footer />
		</div>
	);
}
