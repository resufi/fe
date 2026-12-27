import { TonConnectButton, useTonAddress, useTonConnectUI } from "@tonconnect/ui-react";
import { TonMark } from "../TonMark/TonMark.tsx";
import { t } from "../../i18n/index.ts";
import type { useSolanaWallet } from "../../hooks/useSolanaWallet.ts";
import type { EvmWallet } from "../../hooks/useEvmWallet.ts";
import type { ChainId } from "../../lib/chains.ts";
import { EVM_CHAINS } from "../../lib/evm.ts";
import { SolanaConnect } from "../SolanaConnect/SolanaConnect.tsx";
import { EvmConnect } from "../EvmConnect/EvmConnect.tsx";
import css from "./NetworkControls.module.css";

/** Until a TON wallet is connected, our own short label replaces TON Connect's. */
function TonButton() {
	const [ui] = useTonConnectUI();
	const address = useTonAddress();
	if (address) return <TonConnectButton />;
	return (
		<button type="button" className={css.ton} onClick={() => void ui.openModal()}>
			<TonMark size={16} />
			{t("Connect")}
		</button>
	);
}

type Props = {
	chain: ChainId;
	solana: ReturnType<typeof useSolanaWallet>;
	evm: EvmWallet;
};

export function NetworkControls({
	chain,
	solana,
	evm,
}: Props) {
	return (
		<span className={css.controls}>
			<span className={css.wallet} data-tour="wallet">
				{chain === "ton" ? (
					<TonButton />
				) : chain in EVM_CHAINS ? (
					<EvmConnect wallet={evm} chain={chain} />
				) : (
					<SolanaConnect wallet={solana} />
				)}
			</span>
		</span>
	);
}
