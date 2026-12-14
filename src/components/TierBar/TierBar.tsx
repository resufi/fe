import type { TierState } from "../../hooks/useTier.ts";
import { useId } from "react";
import { POINTS_PER_USD_DAY, STARTER, TIERS } from "../../lib/tiers.ts";
import css from "./TierBar.module.css";

/** Info button with a popover listing every tier, its threshold and points boost. */
function TierInfo({ current }: { current: string | null }) {
	const id = useId();
	return (
		<>
			<button
				type="button"
				className={css.info}
				{...({ popovertarget: id } as object)}
				aria-label="All tiers"
				title="All tiers"
			>
				<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
					<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
					<path d="M8 7.2v4M8 4.6v.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
				</svg>
			</button>
			<div id={id} {...({ popover: "auto" } as object)} className={css.pop}>
				<div className={css.popHead}>
					<p className={css.popTitle}>Tiers</p>
					<button
						type="button"
						className={css.close}
						{...({ popovertarget: id, popovertargetaction: "hide" } as object)}
						aria-label="Close"
					>
						<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
							<path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
						</svg>
					</button>
				</div>
				<table className={css.popTable}>
					<thead>
						<tr>
							<th>Tier</th>
							<th>Deposit from</th>
							<th>Points / day</th>
						</tr>
					</thead>
					<tbody>
						{TIERS.map((t) => (
							<tr key={t.id} className={t.id === current ? css.popOn : undefined}>
								<td>{t.name}</td>
								<td className="num">${t.at.toLocaleString("en-US")}</td>
								<td className="num">{Math.round(t.at * POINTS_PER_USD_DAY * t.boost).toLocaleString("en-US")}</td>
							</tr>
						))}
					</tbody>
				</table>
				<p className={css.popNote}>At the tier's minimum deposit. Every $1 earns 1 point a day, and higher tiers multiply it.</p>
			</div>
		</>
	);
}

function note(state: TierState) {
  const goal = (have: number, next: { at: number; name: string }) => (
    <>
      {have}/<span className={css.goal}>{next.at}</span> <span className={css.to}>to {next.name}</span>
    </>
  );
  if (!state.connected) return goal(0, { at: 100, name: "Novice" });
  if (state.loading || state.deposited === null) return "Reading your deposits";
  const { next } = state.progress;
  if (!next) return "Top tier reached";
  return goal(Math.floor(state.deposited), next);
}

/** Opens the wallet picker that sits in the page header. */
function openWalletPicker() {
	const el = document.querySelector<HTMLElement>(
		'[data-tour="wallet"] button, [data-tour="wallet"] [role="button"]',
	);
	if (el) el.click();
	else location.hash = "#/";
}

export const TierBar = ({ state }: { state: TierState }) => {
  const { tier, ratio } = state.progress;
  const known = state.connected && !state.loading && state.deposited !== null;
  const locked = !state.connected;

  return (
    <section
      className={`${css.wrap} ${locked ? css.locked : ""}`}
      aria-label="Your tier"
      data-tier
    >
      {locked && (
				<button type="button" className={css.overlay} onClick={openWalletPicker}>
					<span className={css.cta}>Connect wallet</span>
				</button>
			)}
      <div className={css.body} aria-hidden={locked || undefined}>
        <header className={css.head}>
          <span className={css.name}>
            <span className={css.caption}>Tier</span>
            {tier?.name ?? STARTER}
            <TierInfo current={tier?.id ?? null} />
          </span>
          <span className={css.note}>{note(state)}</span>
        </header>

        <div
          className={css.track}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={known ? Math.round(ratio * 100) : 0}
          aria-valuetext={`${tier?.name ?? STARTER}, ${Math.round(ratio * 100)} percent to the next tier`}
        >
          <div
            className={css.fill}
            style={{
              transform: `scaleX(${known ? ratio : 0})`,
            }}
          />
        </div>
      </div>
    </section>
  );
};
