import { TRANCHES } from "../../lib/config.ts";
import css from "./Charts.module.css";

/**
 * Same boxes as PoolCharts with the plots replaced by placeholders, so the
 * page keeps its height while a pool's data and the chart code load.
 */
export function ChartsSkeleton() {
	return (
		<section className={css.row} aria-busy="true" aria-label="Loading charts">
			<article className={css.card}>
				<header className={css.head}>
					<h3 className={css.title}>Yield over time</h3>
					<div className={`${css.ranges} ${css.ghostRanges}`}>
						{["1M", "3M", "1Y", "All"].map((r) => (
							<span key={r} className={css.range}>
								{r}
							</span>
						))}
					</div>
				</header>
				<div className={css.loading} style={{ height: 260 }} />
				<p className={css.foot}>
					<span className={css.ghostText}>Loading the yield history for this pool</span>
				</p>
			</article>

			<article className={css.card}>
				<header className={css.head}>
					<h3 className={css.title}>Deposits by tier</h3>
				</header>
				<div className={css.ringBox} style={{ height: 260 }}>
					<div className={css.ring} />
				</div>
				<ul className={css.legend}>
					{[2, 1, 0].map((id) => (
						<li key={id}>
							<span className={css.dot} style={{ background: "var(--line)" }} />
							<span className={css.ghostText}>{TRANCHES[id].name}</span>
						</li>
					))}
				</ul>
			</article>
		</section>
	);
}
