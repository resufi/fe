import { useEffect, useState } from "react";
import { fetchPoints, entryOf, fmtPoints, type PointsResult } from "../../lib/points.ts";
import css from "./Account.module.css";

/** Points per dollar held, by tranche. */
const RATES = [
	{ name: "Junior", mult: 3, color: "var(--chart-junior)" },
	{ name: "Middle", mult: 2, color: "var(--chart-mezz)" },
	{ name: "Senior", mult: 1, color: "var(--chart-senior)" },
];

export function PointsCard({ address }: { address: string | null }) {
	const [data, setData] = useState<PointsResult | null>(null);

	useEffect(() => {
		void fetchPoints().then(setData);
	}, []);

	const me = data ? entryOf(data, address) : null;

	return (
		<section className={`${css.card} ${css.points}`} aria-label="Points">
			<header className={css.cardHead}>
				<h2 className={css.cardTitle}>Points</h2>
				{me && <span className={`${css.count} num`}>#{me.rank}</span>}
			</header>

			<div className={css.pointsValue}>
				<span className="num">{address ? fmtPoints(me?.points ?? 0) : "—"}</span>
				<span className={css.pointsUnit}>pts</span>
			</div>

			<p className={css.pointsHint}>
				{address
					? "Earned on every deposit, for value held over time."
					: "Connect a wallet and deposit to start earning."}
			</p>

			<ul className={css.rates}>
				{RATES.map((r) => (
					<li key={r.name}>
						<i style={{ background: r.color }} />
						{r.name}
						<b className="num">×{r.mult}</b>
					</li>
				))}
			</ul>
		</section>
	);
}
