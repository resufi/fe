import { useCallback, useEffect, useMemo, useState } from "react";
import type { EChartsCoreOption } from "echarts/core";
import { TRANCHES } from "../../lib/config.ts";
import { POOLS } from "../../lib/pools.ts";
import { CHANGED, readPositions } from "../../lib/positionHistory.ts";
import { EChart, type Palette } from "./EChart.tsx";
import { dateLabel } from "./PoolCharts.tsx";
import css from "./Charts.module.css";
import { trackMetrics } from "../../hooks/useMetricsTracker.ts";

const ORDER = [2, 1, 0];

export function PositionsChart({ addresses }: { addresses: string[] }) {
	const key = addresses.join(",");
	const [version, setVersion] = useState(0);
	useEffect(() => {
		const bump = () => setVersion((v) => v + 1);
		window.addEventListener(CHANGED, bump);
		return () => window.removeEventListener(CHANGED, bump);
	}, []);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const snaps = useMemo(() => readPositions(addresses), [key, version]);
	const pools = [...new Set(snaps.map((s) => s.pool))];
	const [picked, setPicked] = useState<string | null>(null);
	const pool = picked && pools.includes(picked) ? picked : pools[0];
	const rows = snaps.filter((s) => s.pool === pool);
	const unit = rows[0]?.unit ?? "";

	const build = useCallback(
		(p: Palette): EChartsCoreOption => ({
			animationDuration: 600,
			grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
			legend: {
				top: 0,
				left: 0,
				icon: "roundRect",
				itemWidth: 10,
				itemHeight: 4,
				textStyle: { color: p.muted, fontSize: 12, fontFamily: p.sans },
			},
			tooltip: {
				trigger: "axis",
				backgroundColor: p.bg,
				borderColor: p.line,
				textStyle: { color: p.fg, fontFamily: p.sans, fontSize: 12 },
				valueFormatter: (v: unknown) =>
					typeof v === "number" ? `${v.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${unit}` : "—",
			},
			xAxis: {
				type: "time",
				axisLine: { lineStyle: { color: p.line } },
				axisTick: { show: false },
				splitNumber: 5,
				axisLabel: {
					color: p.muted,
					fontFamily: p.mono,
					fontSize: 11,
					hideOverlap: true,
					formatter: dateLabel,
				},
			},
			yAxis: {
				type: "value",
				axisLabel: { color: p.muted, fontFamily: p.mono, fontSize: 11 },
				splitLine: { lineStyle: { color: p.line, type: "dashed", opacity: 0.6 } },
			},
			dataZoom: [{ type: "inside" }],
			series: ORDER.map((id) => ({
				name: TRANCHES[id].name,
				type: "line",
				stack: "total",
				step: "end",
				showSymbol: rows.length < 3,
				data: rows.map((r) => [r.t, r.values[id] ?? 0]),
				lineStyle: { width: 1.5, color: p.tranche[id] },
				itemStyle: { color: p.tranche[id] },
				areaStyle: { color: p.tranche[id], opacity: 0.22 },
				emphasis: { focus: "series" },
			})),
		}),
		[rows, unit],
	);

	if (!rows.length) {
		return (
			<p className={css.note}>
				No positions recorded yet. Once you hold a tier, its value is tracked here over time.{" "}
				<a href="#/">Pick a pool</a> to make the first deposit.
			</p>
		);
	}

	return (
		<>
			{pools.length > 1 && (
				<div className={css.ranges} role="group" aria-label="Pool">
					{pools.map((id) => (
						<button
							key={id}
							type="button"
							className={`${css.range} ${id === pool ? css.rangeOn : ""}`}
							aria-pressed={id === pool}
							onClick={() => {
								setPicked(id);
								const p = POOLS.find((x) => x.id === id);
								trackMetrics({
									eventMessage: "Positions chart pool selected",
									chain: p?.chain,
									pool_id: id,
									pool_name: p?.label ?? id,
								});
							}}
						>
							{POOLS.find((p) => p.id === id)?.label ?? id}
						</button>
					))}
				</div>
			)}
			<EChart build={build} height={240} label="Your positions over time" />
			<p className={css.foot}>Recorded in this browser each time the app reads your positions.</p>
		</>
	);
}
