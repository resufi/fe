import { useEffect, useRef, useState, type ReactNode } from "react";
import { DepositedTotal } from "./components/Account/DepositedTotal.tsx";

import { BALANCED, TRANCHES } from "./lib/config.ts";
import { fmtAmount, fmtBps, fmtDuration, shortAddress } from "./lib/format.ts";
import { explorerAddressUrl } from "./lib/explorer.ts";
import { useProtocol } from "./hooks/useProtocol.ts";
import { hasApiKey } from "./lib/chain.ts";
import { Waterfall, rateView } from "./components/Waterfall/Waterfall.tsx";
import { DepositPanel } from "./components/DepositPanel/DepositPanel.tsx";
import { PositionsPanel } from "./components/PositionsPanel/PositionsPanel.tsx";
import { Logo } from "./components/Logo/Logo.tsx";
import { ChainNotReady } from "./components/ChainNotReady/ChainNotReady.tsx";
import { NetworkControls } from "./components/NetworkControls/NetworkControls.tsx";
import { ThemeToggle } from "./components/ThemeToggle/ThemeToggle.tsx";
import { TourButton } from "./components/TourButton/TourButton.tsx";
import { recordPositions } from "./lib/positionHistory.ts";
import { AccountButton } from "./components/Account/AccountButton.tsx";
import { PoolControls } from "./components/PoolControls/PoolControls.tsx";
import { SolanaPanel } from "./components/SolanaPanel/SolanaPanel.tsx";
import { useTonAccount } from "./hooks/useTonAccount.ts";
import { useSolanaWallet } from "./hooks/useSolanaWallet.ts";
import { useEvmWallet } from "./hooks/useEvmWallet.ts";
import { EvmPanel } from "./components/EvmPanel/EvmPanel.tsx";
import { EvmPositions } from "./components/EvmPositions/EvmPositions.tsx";
import type { EvmWallet } from "./hooks/useEvmWallet.ts";
import type { ProtocolData } from "./hooks/useProtocol.ts";
import { CHAINS, saveChain, type ChainId } from "./lib/chains.ts";
import { loadCategory, saveCategory, type CategoryId } from "./lib/categories.ts";
import { poolsOfCategory } from "./lib/pools.ts";
import { CategoryGrid } from "./components/CategoryGrid/CategoryGrid.tsx";
import { evmChain, EVM_CHAINS, valueDecimals } from "./lib/evm.ts";
import { findPool, loadPool, savePool, shareDecimalsOf, type Pool } from "./lib/pools.ts";
import { navigate, parseRoute, useRoute } from "./lib/route.ts";
import {
	DetailsSkeleton,
	FormSkeleton,
	HeroSkeleton,
} from "./components/HeroSkeleton/HeroSkeleton.tsx";
import { TierBar } from "./components/TierBar/TierBar.tsx";
import { useTier } from "./hooks/useTier.ts";
import { useHeightHold } from "./hooks/useHeightHold.ts";
import { Footer } from "./components/Footer/Footer.tsx";
import css from "./App.module.css";
import { trackMetrics } from "./hooks/useMetricsTracker.ts";
import { useTrackerOnMount } from "./hooks/useTrackerOnMount.ts";
import { useTrackPageTime } from "./hooks/useTrackPageTime.ts";
import { useAnalyticsUser } from "./hooks/useAnalyticsUser.ts";
import { t } from "./i18n/index.ts";
import { LangSwitch } from "./components/LangSwitch/LangSwitch.tsx";
import { AssetPicker } from "./components/AssetPicker/AssetPicker.tsx";
import { AssetIcon } from "./components/AssetPicker/AssetIcon.tsx";
import { useMobile } from "./hooks/useMobile.ts";

function connectPrompt(chain: ChainId, network: string): string {
	if (chain in EVM_CHAINS)
		return t("Connect an EVM wallet to deposit. Pool state above is live on-chain.");
	if (chain === "solana")
		return t("Connect a Solana wallet to deposit. Pool state above is live from {network}.", { network });
	return t("Pick a tranche, then connect a wallet to deposit.");
}

const APP_OPENED = { event_type: "App page opened" };

const initialLinkPool = () => {
	const r = parseRoute(
		typeof location === "undefined" ? "" : location.pathname,
		typeof location === "undefined" ? "" : location.hash,
	);
	return r.kind === "app" && r.pool ? findPool(r.pool) : undefined;
};

export default function App() {
	const route = useRoute();
	const [pool, setPoolState] = useState<Pool>(() => {
		// A link like /base-cbbtc wins over everything else.
		const fromLink = initialLinkPool();
		if (fromLink) return fromLink;
		// A remembered category decides the starting pool: coming back to the app
		// must land where the person left, not on the first pool overall.
		const saved = loadCategory();
		return (saved ? poolsOfCategory(saved)[0] : undefined) ?? loadPool();
	});
	const [category, setCategoryState] = useState<CategoryId>(
		() => initialLinkPool()?.category ?? loadCategory() ?? pool.category,
	);
	const solana = useSolanaWallet();
	const held = useHeightHold();
	const mobile = useMobile();
	const [pickerOpen, setPickerOpen] = useState(false);
	const [moreOpen, setMoreOpen] = useState(false);

	const evm = useEvmWallet(EVM_CHAINS[pool.chain] ?? evmChain("hyperevm"));
	const { data, error, loading, refresh, network } = useProtocol(
		pool,
		pool.chain === "solana" ? solana.address : null,
		pool.chain in EVM_CHAINS ? evm.address : null,
	);
	const wallet = useTonAccount();
	const [selected, setSelected] = useState(BALANCED);
	const chain = pool.chain;

	function switchPool(p: Pool) {
		if (p.id !== pool.id)
			trackMetrics({ eventMessage: "Pool selected", chain: p.chain, pool_id: p.id, pool_name: p.label });
		setPoolState(p);
		savePool(p.id);
		saveChain(p.chain);
		// Keep the address bar shareable: every asset has its own link.
		navigate(`/${p.id}`, { replace: true });
	}

	// A pasted / edited link, or the browser's Back button returning from docs.
	useEffect(() => {
		if (route.kind !== "app" || !route.pool) return;
		const p = findPool(route.pool);
		if (!p) return;
		setPoolState((cur) => (cur.id === p.id ? cur : p));
		setCategoryState(p.category);
		savePool(p.id);
		saveCategory(p.category);
		saveChain(p.chain);
	}, [route]);

	// Plain entry: put the current pool into the URL so it can be copied. Old
	// hash links (#/base-cbbtc) are rewritten to the clean path too.
	useEffect(() => {
		const clean = route.kind === "app" && route.pool && findPool(route.pool);
		if (clean && !location.hash.startsWith("#/")) return;
		navigate(`/${pool.id}`, { replace: true });
		// Only on mount; later pool changes go through switchPool.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	function pickCategory(id: CategoryId) {
		if (id === category) return;
		held.hold();
		trackMetrics({ eventMessage: "Category selected", eventProperties: { category: id } });
		setCategoryState(id);
		saveCategory(id);
		const next = poolsOfCategory(id)[0];
		if (next) switchPool(next);
	}

	function switchChain(id: ChainId) {
		if (id !== chain)
			trackMetrics({ eventMessage: "Network selected", chain: id, eventProperties: { network_name: CHAINS[id].name } });
		// Stay inside the category: switching chain must not jump to another
		// asset class.
		const inCat = poolsOfCategory(category).filter(
			(p) => p.chain === id,
		);
		if (inCat[0]) switchPool(inCat[0]);
	}

	const activeAddress =
		(chain === "solana"
			? solana.address
			: chain in EVM_CHAINS
				? evm.address
				: wallet) ||
		solana.address ||
		evm.address ||
		wallet ||
		null;

	const live = data;
	const positionsOwner =
		chain === "solana" ? solana.address : chain in EVM_CHAINS ? evm.address : wallet || null;
	useEffect(() => {
		if (!live?.wallet || !positionsOwner) return;
		const d = valueDecimals(pool);
		const values = [0, 0, 0];
		for (const p of live.wallet.positions) {
			values[p.trancheId] += Number(p.valueNow) / 10 ** d;
		}
		recordPositions(positionsOwner, {
			t: Date.now(),
			pool: pool.id,
			unit: pool.kind === "coupon" ? pool.unit : pool.asset,
			values,
		});
	}, [live, positionsOwner, pool]);
	const emptyByPool = useRef(new Map<string, boolean>());
	if (live) {
		emptyByPool.current.set(
			pool.id,
			live.tranches.every((t) => t.totalAssets === 0n),
		);
	}
	const [deposited, setDeposited] = useState<number | null>(null);
	const tier = useTier(activeAddress, activeAddress ? deposited : undefined);
	useAnalyticsUser({ solana, evm, evmNetwork: evm.chainName });
	useTrackerOnMount(APP_OPENED);
	useTrackPageTime("App page");
	const controls = (
		<PoolControls
			chains={[...new Set(poolsOfCategory(category).map((p) => p.chain))]}
			chain={chain}
			onChainChange={switchChain}
			pools={poolsOfCategory(category).filter((p) => p.chain === chain)}
			pool={pool}
			onPoolChange={switchPool}
		/>
	);

	const selectTranche = (id: number) => {
		setSelected(id);
		trackMetrics({
			eventMessage: "Tranche selected",
			chain: pool.chain,
			pool_id: pool.id,
			pool_name: pool.label,
			eventProperties: { tranche: TRANCHES[id].name },
		});
	};

	const chart = (top?: ReactNode) =>
		live ? (
			<Waterfall
				tranches={live.tranches}
				headroom={live.headroom}
				mandate={pool.mandate}
				rate={live.rate}
				baseApy={live.baseApy}
				asset={pool.kind === "coupon" ? pool.unit : pool.asset}
				decimals={valueDecimals(pool)}
				kind={pool.kind}
				priceFeed={pool.priceFeed}
				underlying={pool.asset}
				stock={pool.category === "stocks"}
				controls={top}
				selected={selected}
				onSelect={selectTranche}
			/>
		) : (
			<HeroSkeleton
				controls={top}
				kind={pool.kind}
				empty={emptyByPool.current.get(pool.id) ?? pool.kind === "coupon"}
				asset={pool.kind === "coupon" ? pool.unit : pool.asset}
				priceFeed={pool.priceFeed}
			/>
		);

	const side = (
		<>
			{chain in EVM_CHAINS ? (
				<EvmActions
					chain={chain}
					data={live}
					selected={selected}
					pool={pool}
					evm={evm}
					onDone={() => void refresh()}
				/>
			) : chain === "solana" ? (
				!solana.address ? (
					<p className={css.state}>{connectPrompt(chain, network)}</p>
				) : live ? (
					<SolanaPanel
						data={live}
						trancheId={selected}
						asset={pool.asset}
						decimals={pool.decimals}
						shareDecimals={shareDecimalsOf(pool)}
						contracts={pool.solana}
						wallet={solana}
						onDone={() => void refresh()}
					/>
				) : (
					<FormSkeleton />
				)
			) : !wallet ? (
				<p className={css.state}>{connectPrompt(chain, network)}</p>
			) : live ? (
				<>
					<DepositPanel
						data={live}
						trancheId={selected}
						pool={pool}
						onDone={() => void refresh()}
					/>
					<PositionsPanel
						data={live}
						withdrawDelay={live.vault.withdrawDelay}
						asset={pool.asset}
						unit={pool.unit}
						decimals={pool.decimals}
						shareDecimals={shareDecimalsOf(pool)}
						onDone={() => void refresh()}
					/>
				</>
			) : (
				<FormSkeleton />
			)}
		</>
	);

	const liveNote = live && (error || (chain === "ton" && !hasApiKey)) && (
		<p className={`${css.state} small`}>
			{error
				? t("Couldn't read live data: {error}", { error })
				: t("Public node is rate-limited, so reads are slow. A toncenter API key removes the limit.")}{" "}
			<button className={css.linkish} onClick={() => void refresh()}>
				{t("Refresh")}
			</button>
		</p>
	);

	if (mobile) {
		const view = live
			? rateView(
					selected,
					pool.mandate,
					pool.kind,
					live.tranches,
					live.tranches.reduce((sum, x) => sum + x.totalAssets, 0n),
					live.baseApy,
				)
			: null;
		const rate = view && /\d/.test(view.label) ? `${view.label} ${t(view.caption).split(" · ")[0]}` : "";
		const gate = !CHAINS[chain].deployed ? (
			<ChainNotReady chain={chain} />
		) : !pool.deployed ? (
			<NotDeployed pool={pool} />
		) : !live && error ? (
			<p className={css.state}>
				{error}{" "}
				<button className={css.linkish} onClick={() => void refresh()}>
					{t("Retry")}
				</button>
			</p>
		) : null;

		return (
			<div className={css.page}>
				<header className={`${css.topbar} ${css.mobileTop}`}>
					<span className={css.brand}>
						<Logo />
						{network === "testnet" && <span className={css.chip}>testnet</span>}
					</span>
					<span className={css.actions}>
						<TourButton />
						<LangSwitch />
						<ThemeToggle />
						<NetworkControls chain={chain} solana={solana} evm={evm} />
					</span>
				</header>

				<div className={`${css.tier} ${css.mobileTier}`}>
					<DepositedTotal
						ton={wallet || null}
						solana={solana.address ?? null}
						evm={evm.address ?? null}
						onTotal={setDeposited}
					/>
					<TierBar state={tier} />
				</div>

				<div className={css.mobileFlow}>
					<button
						type="button"
						className={css.pick}
						data-tour="picker"
						aria-label={t("Change asset or tier")}
						onClick={() => setPickerOpen(true)}
					>
						<AssetIcon asset={pool.asset} chain={pool.chain} size={40} />
						<span className={css.pickText}>
							<span className={css.pickTitle}>
								{pool.asset} · {CHAINS[chain].name}
							</span>
							<span className={css.pickSub}>
								{t("{tier} tier", { tier: t(TRANCHES[selected].name) })}
								{rate ? ` · ${rate}` : ""}
							</span>
						</span>
						<span className={css.pickChange}>{t("Change")} ⌄</span>
					</button>

					<div className={css.mobileCard}>{gate ?? side}</div>

					{!gate && (
						<>
							<button
								type="button"
								className={css.more}
								aria-expanded={moreOpen}
								onClick={() => setMoreOpen((v) => !v)}
							>
								{moreOpen ? t("Less details") : t("More details")} {moreOpen ? "⌃" : "⌄"}
							</button>
							{moreOpen && (
								<div className={css.moreBody}>
									{chart()}
									{liveNote}
									{live ? (
										<Details vault={live.vault} pool={pool} loading={loading} />
									) : (
										<DetailsSkeleton />
									)}
								</div>
							)}
						</>
					)}
				</div>

				<Footer />

				{pickerOpen && (
					<AssetPicker
						pool={pool}
						tierId={selected}
						live={live}
						onClose={() => setPickerOpen(false)}
						onConfirm={(p, id) => {
							setPickerOpen(false);
							if (id !== selected) selectTranche(id);
							if (p.id !== pool.id) {
								switchPool(p);
								setCategoryState(p.category);
								saveCategory(p.category);
							}
						}}
						onCompare={() => {
							setPickerOpen(false);
							setMoreOpen(true);
						}}
					/>
				)}
			</div>
		);
	}

	return (
		<div className={css.page}>
			<header className={css.topbar}>
				<span className={css.brand}>
					<Logo />
					<span className={css.brandName}>Resu</span>
					{network === "testnet" && <span className={css.chip}>testnet</span>}
				</span>
				<span className={css.actions}>
					<TourButton />
					<span className={css.desktopOnly}>
						<LangSwitch />
						<ThemeToggle />
					</span>
					<AccountButton />
					<NetworkControls chain={chain} solana={solana} evm={evm} />
				</span>
			</header>

			<h1 className={css.lede} data-lede>
				{t("Choose your risk on any asset -")}{" "}
				<br />
				{t("from protected to high-upside")}
			</h1>

			<p className={css.subhead}>
				{t("Built first for tokenized real-world assets - and just as at home with ETH, staking tokens and yield-bearing stablecoins. One deposit, your choice of risk.")}
			</p>

			<div className={css.tier}>
				<DepositedTotal
					ton={wallet || null}
					solana={solana.address ?? null}
					evm={evm.address ?? null}
					onTotal={setDeposited}
				/>
				<TierBar state={tier} />
			</div>

			<section className={css.openCard} aria-labelledby="open-position">
			<h2 id="open-position" className={css.openTitle}>{t("Open position")}</h2>
			<CategoryGrid active={category} onPick={pickCategory} />

			<div ref={held.outer} className={css.content}>
				<div ref={held.inner}>
					{!CHAINS[chain].deployed ? (
						<div className={css.stateBlock}>
							{controls}
							<ChainNotReady chain={chain} />
						</div>
					) : !pool.deployed ? (
						<div className={css.stateBlock}>
							{controls}
							<NotDeployed pool={pool} />
						</div>
					) : !live && error ? (
						<div className={css.stateBlock}>
							{controls}
							<p className={css.state}>
								{error}{" "}
								<button className={css.linkish} onClick={() => void refresh()}>
									{t("Retry")}
								</button>
							</p>
						</div>
					) : (
						<>
							<div className={css.hero}>
								{chart(controls)}

								<div className={css.side}>
									{side}
								</div>
							</div>

							{liveNote}

							{live ? (
								<Details vault={live.vault} pool={pool} loading={loading} />
							) : (
								<DetailsSkeleton />
							)}
						</>
					)}
				</div>
			</div>
			</section>

			<Footer />
		</div>
	);
}

function EvmActions({
	chain,
	data,
	selected,
	pool,
	evm,
	onDone,
}: {
	chain: ChainId;
	data: ProtocolData | null;
	selected: number;
	pool: Pool;
	evm: EvmWallet;
	onDone: () => void;
}) {
	return (
		<>
			{!evm.address ? (
				<p className={css.state}>{connectPrompt(chain, "")}</p>
			) : data ? (
				<EvmPanel
					data={data}
					trancheId={selected}
					pool={pool}
					wallet={evm}
					onDone={onDone}
				/>
			) : (
				<FormSkeleton />
			)}
			<EvmPositions data={data} pool={pool} wallet={evm} onDone={onDone} />
		</>
	);
}

function Details({
	vault,
	pool,
	loading,
}: {
	pool: Pool;
	vault: {
		maxLossBps: number;
		withdrawDelay: number;
		principalDeposited: bigint;
		cumulativeLoss: bigint;
	};
	loading: boolean;
}) {
	const m = pool.mandate;
	return (
		<details
			className={css.details}
			onToggle={(e) =>
				trackMetrics({
					eventMessage: e.currentTarget.open ? "Rules and addresses opened" : "Rules and addresses closed",
					chain: pool.chain,
					pool_id: pool.id,
					pool_name: pool.label,
				})
			}
		>
			<summary>{t("Rules and addresses")}{loading ? ` · ${t("refreshing")}` : ""}</summary>

			<dl className={css.facts}>
				<div>
					<dt>{t("Loss cap")}</dt>
					<dd className="num">{fmtBps(vault.maxLossBps)}</dd>
				</div>
				<div>
					<dt>{t("Withdrawal")}</dt>
					<dd className="num">{fmtDuration(vault.withdrawDelay)}</dd>
				</div>
				<div>
					<dt>{t("Protected fee")}</dt>
					<dd className="num">{fmtBps(m.seniorFeeBps)}</dd>
				</div>
				<div>
					<dt>{t("Total deposited")}</dt>
					<dd className="num">
						{fmtAmount(vault.principalDeposited, 2, BigInt(valueDecimals(pool)))}
					</dd>
				</div>
				<div>
					<dt>{t("Losses applied")}</dt>
					<dd className="num">
						{fmtAmount(vault.cumulativeLoss, 2, BigInt(valueDecimals(pool)))}
					</dd>
				</div>
			</dl>

			<p className="muted small">
				{t("The mandate is immutable: different rules mean a different vault, not an edit.")}
			</p>

			<ul className={css.addrs}>
				<li>
					{t("Vault")} <Addr pool={pool} addr={pool.vault} />
				</li>

				{pool.registry && (
					<li>
						{t("Registry")} <Addr pool={pool} addr={pool.registry} />
					</li>
				)}
				<li>
					{t("Asset")} ({pool.asset}) <Addr pool={pool} addr={pool.jettonMaster} />
				</li>

				{pool.trancheMasters.map((addr, i) => (
					<li key={addr}>
						{t("{tier} shares", { tier: t(TRANCHES[i].tech) })} <Addr pool={pool} addr={addr} />
					</li>
				))}
			</ul>
		</details>
	);
}

function Addr({ pool, addr }: { pool: Pool; addr: string | null }) {
	if (!addr) return <code>-</code>;
	return (
		<a
			className={css.addrLink}
			href={explorerAddressUrl(pool, addr)}
			target="_blank"
			rel="noreferrer"
			title={addr}
		>
			<code>{shortAddress(addr)}</code>
		</a>
	);
}

function NotDeployed({ pool }: { pool: Pool }) {
	return (
		<section>
			<h2 className={css.title}>{t("{pool} is not live yet", { pool: pool.label })}</h2>
			<p className="muted small">
				{t("The contracts are ready and this pool is next in line. Pick another pool above to deposit today.")}
			</p>
		</section>
	);
}
