import type { ComponentType } from "react";
import TokenCBBTC from "@web3icons/react/icons/tokens/TokenCBBTC";
import TokenETH from "@web3icons/react/icons/tokens/TokenETH";
import TokenMON from "@web3icons/react/icons/tokens/TokenMON";
import TokenSOL from "@web3icons/react/icons/tokens/TokenSOL";
import TokenTON from "@web3icons/react/icons/tokens/TokenTON";
import TokenUSDC from "@web3icons/react/icons/tokens/TokenUSDC";
import TokenUSDE from "@web3icons/react/icons/tokens/TokenUSDE";
import css from "./AssetIcon.module.css";

type Icon = ComponentType<{ size?: number | string; variant?: "branded" | "mono" | "background" }>;

// Derivatives without their own icon in the library show their underlying coin.
const ICONS: Record<string, Icon> = {
	USDC: TokenUSDC,
	cbBTC: TokenCBBTC,
	WETH: TokenETH,
	waETH: TokenETH,
	JitoSOL: TokenSOL,
	devSOL: TokenSOL,
	tsTON: TokenTON,
	tsUSDe: TokenUSDE,
	aprMON: TokenMON,
};

export function AssetIcon({ asset, size = 18 }: { asset: string; size?: number }) {
	const Icon = ICONS[asset];
	if (Icon) {
		return (
			<span className={css.icon} style={{ width: size, height: size }} aria-hidden="true">
				<Icon size={size} variant="branded" />
			</span>
		);
	}
	return (
		<span
			className={`${css.icon} ${css.letter}`}
			style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
			aria-hidden="true"
		>
			{asset.replace(/^[a-z]+/, "").charAt(0) || asset.charAt(0).toUpperCase()}
		</span>
	);
}
