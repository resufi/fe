import { lazy, Suspense, useEffect } from "react";
import { useTonAddress } from "@tonconnect/ui-react";
import { useSolanaWallet } from "../../hooks/useSolanaWallet.ts";
import { useEvmWallet } from "../../hooks/useEvmWallet.ts";
import { useTier } from "../../hooks/useTier.ts";
import { evmChain } from "../../lib/evm.ts";
import { shortAddress } from "../../lib/format.ts";
import { Logo } from "../Logo/Logo.tsx";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle.tsx";
import { TierBar } from "../TierBar/TierBar.tsx";
import { PointsPanel } from "../PointsPanel/PointsPanel.tsx";
import { Footer } from "../Footer/Footer.tsx";
import app from "../../App.module.css";
import css from "./Account.module.css";

const PositionsChart = lazy(() =>
	import("../Charts/PositionsChart.tsx").then((m) => ({ default: m.PositionsChart })),
);

export function AccountPage() {
	const ton = useTonAddress() || null;
	const solana = useSolanaWallet();
	const evm = useEvmWallet(evmChain("base"));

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
					<a className={css.back} href="#/">
						Back to app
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

				<section className={`${css.card} ${css.wide}`}>
					<PointsPanel address={primary} />
				</section>
			</div>

			<Footer />
		</div>
	);
}
