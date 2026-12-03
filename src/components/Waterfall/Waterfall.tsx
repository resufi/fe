import type { ReactNode } from "react";

import { TrancheState } from "../../lib/chain.ts";
import { Mandate, TRANCHES } from "../../lib/config.ts";
import type { Pool, PoolKind } from "../../lib/pools.ts";
import { fmtAmount, fmtBps, toGram } from "../../lib/format.ts";
import s from "./Waterfall.module.css";

type Props = {
	tranches: TrancheState[];
	headroom: bigint;
	mandate: Mandate;
	rate: number | null;

	asset: string;

	decimals: number;

	kind: PoolKind;
	priceFeed?: Pool["priceFeed"];

	controls?: ReactNode;
	selected: number;
	onSelect: (id: number) => void;
};

function rateLabel(
	id: number,
	m: Mandate,
	kind: PoolKind,
	juniorAssets: bigint,
	total: bigint,
): string {
	if (kind === "coupon") {
		if (id === 2) return `+${fmtBps(m.seniorRateBps ?? 0)}`;
		if (id === 1) return `+${fmtBps(m.mezzRateBps ?? 0)}`;

		if (juniorAssets > 0n)
			return `${(Number(total) / Number(juniorAssets)).toFixed(1)}×`;
		if (m.weights && m.weights[0] > 0)
			return `${(100 / m.weights[0]).toFixed(1)}×`;
		return "highest yield";
	}
	if (id === 2) return `−${fmtBps(m.seniorFeeBps)}`;
	if (id === 1) {
		const net = (m.seniorFeeBps * m.seniorFeeToMezzBps) / 10000 - m.mezzFeeBps;
		return `${net >= 0 ? "+" : "−"}${fmtBps(Math.abs(net))}`;
	}
	return "highest yield";
}

export function rateCaption(id: number, kind: PoolKind): string {
	if (kind === "coupon")
		return id === 0 ? "price leverage" : "fixed · per year";
	if (id === 2) return "protection fee · yr";
	if (id === 1) return "net · per year";
	return "variable yield";
}

export function Waterfall({
	tranches,
	headroom,
	mandate,
	rate,
	asset,
	decimals,
	kind,
	priceFeed,
	controls,
	selected,
	onSelect,
}: Props) {
	const total = tranches.reduce((sum, t) => sum + t.totalAssets, 0n);
	const empty = total === 0n;

	const order = [2, 1, 0];
	const share = (v: bigint) => Number((v * 10000n) / total) / 100;
	const headroomPct = empty
		? 0
		: Math.min(100, Number((headroom * 10000n) / total) / 100);

	return (
		<section className={s.wf} data-waterfall>
			<header className={s.head}>
				{controls}
				<div className={s.headline}>
					<h2 className={s.title}>
						Risk tiers
						<span className="muted">
							{" "}
							— protected on top, a loss hits the bottom first
						</span>
					</h2>
					{!empty && (
						<span className="muted small">
							{fmtAmount(total, 2, BigInt(decimals))} {asset} pooled
						</span>
					)}
				</div>
			</header>

			<div className={s.stack} data-tour="tiers">
				{order.map((id) => {
					const meta = TRANCHES[id];
					const state = tranches[id];
					const pct = empty ? 0 : share(state.totalAssets);

					return (
						<button
							key={id}
							type="button"
							className={`${s.band} ${selected === id ? s.on : ""}`}
							onClick={() => onSelect(id)}
							aria-pressed={selected === id}
						>
							<span>
								<span className={s.name}>
									{meta.name} <span className="muted small">· {meta.tech}</span>
								</span>
								<span className={s.order}>{meta.order}</span>
							</span>

							<span className={s.figures}>
								{(() => {
									const label = rateLabel(
										id,
										mandate,
										kind,
										tranches[0].totalAssets,
										total,
									);
									const figure = /\d/.test(label);
									return (
										<span
											className={
												figure ? `${s.rate} num` : `${s.rate} ${s.rateWord}`
											}
										>
											{label}
										</span>
									);
								})()}
								<span className={s.caption}>{rateCaption(id, kind)}</span>
								<span className={`${s.pool} num`}>
									{rate === null
										? `${fmtAmount(state.totalAssets, 2, BigInt(decimals))} ${asset}`
										: `${fmtAmount(toGram(state.totalAssets, rate))} GRAM`}
									{!empty && ` · ${pct.toFixed(1)}%`}
								</span>
							</span>
						</button>
					);
				})}
			</div>

			{empty ? (
				<p className="muted small">
					No deposits yet — be the first. Your deposit sets the starting mix.
				</p>
			) : kind === "coupon" ? (
				<p className={s.capNote}>
					Your tier's value tracks the pool live. Aggressive absorbs a drop
					first, then Balanced, and Protected only if both are used up.
				</p>
			) : (
				<div className={s.cap}>
					<div className={s.bar}>
						<div className={s.fill} style={{ width: `${headroomPct}%` }} />
					</div>
					<p className={s.capNote}>
						Loss buffer:{" "}
						<span className="num">
							{fmtAmount(headroom, 2, BigInt(decimals))}
						</span>
						. A loss larger than this is rejected outright.
					</p>
				</div>
			)}
			{priceFeed === "chainlink" && (
				<p className={s.feed}>
					Prices provided by{" "}
					<svg className={s.feedMark} viewBox="0 0 24 24" aria-hidden="true">
						<path
							fill="currentColor"
							d="M12 0L9.798 1.266l-6 3.468L1.596 6v12l2.202 1.266 6.055 3.468L12.055 24l2.202-1.266 5.945-3.468L22.404 18V6l-2.202-1.266-6-3.468zM6 15.468V8.532l6-3.468 6 3.468v6.936l-6 3.468z"
						/>
					</svg>
					<a
						className={s.feedLink}
						href="https://chain.link/"
						target="_blank"
						rel="noopener noreferrer"
					>
						Chainlink
					</a>
				</p>
			)}
		</section>
	);
}
