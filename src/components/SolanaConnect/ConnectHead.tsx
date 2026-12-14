import { Logo } from "../Logo/Logo.tsx";
import css from "./SolanaConnect.module.css";

/** Shared top of the wallet pickers: help, close, logo, title and hint. */
export function ConnectHead({ onClose, title = "Connect Wallet" }: { onClose: () => void; title?: string }) {
	return (
		<header className={css.head}>
			<a className={css.corner} href="#/docs/01-overview" aria-label="What is a wallet?" onClick={onClose}>
				?
			</a>
			<button type="button" className={`${css.corner} ${css.close}`} onClick={onClose} aria-label="Close">
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
				</svg>
			</button>
			<span className={css.logo}>
				<Logo />
			</span>
			<h2 className={css.title}>{title}</h2>
			<p className={css.hint}>Select a wallet from the list below</p>
		</header>
	);
}

/** Footer link for people without a wallet yet. */
export function NoWallet({ href }: { href: string }) {
	return (
		<a className={css.noWallet} href={href} target="_blank" rel="noreferrer">
			<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
				<rect x="3" y="6" width="18" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
				<path d="M15 12.5h6" stroke="currentColor" strokeWidth="1.5" />
			</svg>
			I don't have a wallet
		</a>
	);
}
