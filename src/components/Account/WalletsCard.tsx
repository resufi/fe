import { useState, type ReactNode } from "react";
import { useTonConnectUI } from "@tonconnect/ui-react";
import type { useSolanaWallet } from "../../hooks/useSolanaWallet.ts";
import type { EvmWallet } from "../../hooks/useEvmWallet.ts";
import type { ChainId } from "../../lib/chains.ts";
import { shortAddress } from "../../lib/format.ts";
import { SolanaConnect } from "../SolanaConnect/SolanaConnect.tsx";
import { EvmConnect } from "../EvmConnect/EvmConnect.tsx";
import css from "./Account.module.css";

const TonMark = () => (
	<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
		<path
			d="M6.2 5h11.6c1.1 0 1.8 1.2 1.2 2.1L12.9 17.8a1 1 0 0 1-1.8 0L5 7.1C4.4 6.2 5.1 5 6.2 5Zm5 1.8H7.1l4.1 7.4V6.8Zm1.6 0v7.4l4.1-7.4h-4.1Z"
			fill="currentColor"
		/>
	</svg>
);

const SolMark = () => <span className={css.solMark} aria-hidden="true" />;

const EvmMark = () => (
	<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
		<path d="M12 3 6.5 12.2 12 15.4l5.5-3.2L12 3Z" fill="currentColor" />
		<path d="M12 16.5 6.5 13.3 12 21l5.5-7.7-5.5 3.2Z" fill="currentColor" opacity="0.6" />
	</svg>
);

type Row = {
	id: string;
	name: string;
	hint: string;
	mark: ReactNode;
	tone: string;
	address: string | null;
	connect: ReactNode;
};

type Props = {
	ton: string | null;
	solana: ReturnType<typeof useSolanaWallet>;
	evm: EvmWallet;
	evmChain: ChainId;
};

export function WalletsCard({ ton, solana, evm, evmChain }: Props) {
	const [tonUI] = useTonConnectUI();
	const [copied, setCopied] = useState<string | null>(null);

	const rows: Row[] = [
		{
			id: "ton",
			name: "TON",
			hint: "tsTON, tsUSDe",
			mark: <TonMark />,
			tone: "#0098ea",
			address: ton,
			connect: (
				<button type="button" className={css.connect} onClick={() => void tonUI.openModal()}>
					Connect
				</button>
			),
		},
		{
			id: "solana",
			name: "Solana",
			hint: "Project Ø, staking",
			mark: <SolMark />,
			tone: "#9945ff",
			address: solana.address,
			connect: (
				<span className={css.connectSlot}>
					<SolanaConnect wallet={solana} />
				</span>
			),
		},
		{
			id: "evm",
			name: "EVM",
			hint: "Base, Arbitrum, Robinhood, Monad",
			mark: <EvmMark />,
			tone: "#627eea",
			address: evm.address,
			connect: (
				<span className={css.connectSlot}>
					<EvmConnect wallet={evm} chain={evmChain} />
				</span>
			),
		},
	];

	const count = rows.filter((r) => r.address).length;

	async function copy(id: string, value: string) {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(id);
			setTimeout(() => setCopied((c) => (c === id ? null : c)), 1400);
		} catch {
			/* clipboard blocked: nothing to do */
		}
	}

	return (
		<section className={css.card} aria-label="Wallets">
			<header className={css.cardHead}>
				<h2 className={css.cardTitle}>Wallets</h2>
				<span className={`${css.count} num`}>{count}/3 connected</span>
			</header>

			<ul className={css.wallets}>
				{rows.map((r) => (
					<li key={r.id} className={`${css.wallet} ${r.address ? css.walletOn : ""}`}>
						<span className={css.walletMark} style={{ ["--tone" as string]: r.tone }}>
							{r.mark}
						</span>
						<span className={css.walletText}>
							<span className={css.walletName}>
								{r.name}
								<span className={css.status} data-on={r.address ? "" : undefined} />
							</span>
							<span className={css.walletHint}>{r.hint}</span>
						</span>
						{r.address ? (
							<button
								type="button"
								className={`${css.addrChip} num`}
								title={`${r.address} · copy`}
								onClick={() => void copy(r.id, r.address!)}
							>
								{copied === r.id ? "Copied" : shortAddress(r.address)}
								<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
									<rect
										x="8"
										y="8"
										width="11"
										height="11"
										rx="2.5"
										fill="none"
										stroke="currentColor"
										strokeWidth="1.8"
									/>
									<path
										d="M5 15V7a2 2 0 0 1 2-2h8"
										fill="none"
										stroke="currentColor"
										strokeWidth="1.8"
										strokeLinecap="round"
									/>
								</svg>
							</button>
						) : (
							r.connect
						)}
					</li>
				))}
			</ul>
		</section>
	);
}
