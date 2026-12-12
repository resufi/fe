import type { TierState } from "../../hooks/useTier.ts";
import { TIERS } from "../../lib/tiers.ts";
import { TierBar } from "../TierBar/TierBar.tsx";
import css from "./Account.module.css";

const usd = (v: number) =>
	v >= 1000 ? `$${(v / 1000).toLocaleString("en-US")}k` : `$${v.toLocaleString("en-US")}`;

export function TierCard({ state }: { state: TierState }) {
	const current = state.connected ? state.progress.tier.id : null;
	const reached = TIERS.findIndex((t) => t.id === current);

	return (
		<section className={`${css.card} ${css.tier} ${css.wide}`} aria-label="Tier">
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
		</section>
	);
}
