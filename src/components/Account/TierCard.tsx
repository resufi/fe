import { useEffect, useRef, useState } from "react";
import type { TierState } from "../../hooks/useTier.ts";
import { TIERS } from "../../lib/tiers.ts";
import { shortAddress } from "../../lib/format.ts";
import { TierBar } from "../TierBar/TierBar.tsx";
import css from "./Account.module.css";

const usd = (v: number) =>
	v >= 1000 ? `$${(v / 1000).toLocaleString("en-US")}k` : `$${v.toLocaleString("en-US")}`;

const NAME_KEY = "resu_account_name";
const DEFAULT_NAME = "Account";

function readNames(): Record<string, string> {
	try {
		return JSON.parse(localStorage.getItem(NAME_KEY) ?? "{}") as Record<string, string>;
	} catch {
		return {};
	}
}

function writeName(address: string, name: string) {
	const all = readNames();
	if (name !== DEFAULT_NAME) all[address] = name;
	else delete all[address];
	try {
		localStorage.setItem(NAME_KEY, JSON.stringify(all));
	} catch {
		/* storage blocked: the name just won't stick */
	}
}

/** Account name, kept per wallet address in this browser. */
function AccountName({ address }: { address: string | null }) {
	const [name, setName] = useState(() => (address && readNames()[address]) || DEFAULT_NAME);
	const [editing, setEditing] = useState(false);
	const input = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (editing) input.current?.select();
	}, [editing]);

	function save(value: string) {
		const next = value.trim().slice(0, 32) || DEFAULT_NAME;
		setName(next);
		setEditing(false);
		if (address) writeName(address, next);
	}

	if (editing)
		return (
			<input
				ref={input}
				className={css.nameInput}
				defaultValue={name}
				maxLength={32}
				aria-label="Account name"
				onBlur={(e) => save(e.currentTarget.value)}
				onKeyDown={(e) => {
					if (e.key === "Enter") save(e.currentTarget.value);
					if (e.key === "Escape") setEditing(false);
				}}
			/>
		);

	return (
		<h1 className={css.name}>
			{name}
			{address && (
				<button
					type="button"
					className={css.rename}
					aria-label="Rename account"
					onClick={() => setEditing(true)}
				>
					<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
						<path
							d="M4 20h4L19 9l-4-4L4 16v4Zm9.5-13.5 4 4"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.8"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</button>
			)}
		</h1>
	);
}

export function TierCard({ state, address }: { state: TierState; address: string | null }) {
	const current = state.connected ? state.progress.tier.id : null;
	const reached = TIERS.findIndex((t) => t.id === current);
	const balance =
		state.connected && state.deposited !== null
			? `$${state.deposited.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
			: "—";

	return (
		<section className={`${css.card} ${css.profile} ${css.wide}`} aria-label="Account">
			<div className={css.profileHead}>
				<div className={css.who}>
					<AccountName key={address ?? "none"} address={address} />
					<p className={css.sub}>
						{address ? (
							<>
								Signed in as <code className="num">{shortAddress(address)}</code>
							</>
						) : (
							"Connect a wallet to see your tier, positions and points."
						)}
					</p>
				</div>
				<div className={css.balance}>
					<span className={css.cardTitle}>Total balance</span>
					<span className={`${css.balanceValue} num`}>{balance}</span>
				</div>
			</div>

			<div className={css.tier}>
				<TierBar state={state} />
				<ol className={css.ladder}>
					{TIERS.map((t, i) => (
						<li
							key={t.id}
							className={`${css.step} ${i <= reached ? css.stepDone : ""} ${
								t.id === current ? css.stepNow : ""
							}`}
							aria-current={t.id === current ? "step" : undefined}
						>
							<span className={css.stepDot} />
							<span className={css.stepName}>{t.name}</span>
							<span className={`${css.stepAt} num`}>{usd(t.at)}</span>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}
