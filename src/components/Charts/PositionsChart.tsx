import { useCallback, useEffect, useMemo, useState } from "react";
import type { EChartsCoreOption } from "echarts/core";
import { TRANCHES } from "../../lib/config.ts";
import { POOLS } from "../../lib/pools.ts";
import { CHANGED, readPositions, type PositionSnapshot } from "../../lib/positionHistory.ts";
import { EChart, type Palette } from "./EChart.tsx";
import { dateLabel } from "./PoolCharts.tsx";
import css from "./Charts.module.css";
import { POSITIONS_HEIGHT } from "./ChartsSkeleton.tsx";

const ORDER = [2, 1, 0];

const compact = (v: number) =>
	v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });

/**
 * Every pool summed in USD: at each snapshot, the latest known USD split of
 * every pool, carried forward until that pool records again.
 */
function combined(snaps: PositionSnapshot[]): PositionSnapshot[] {
	const latest = new Map<string, number[]>();
	const out: PositionSnapshot[] = [];
	for (const s of snaps) {
		if (!s.usd) continue;
		latest.set(s.pool, s.usd);
		const values = [0, 0, 0];
		for (const u of latest.values()) for (let i = 0; i < 3; i++) values[i] += u[i] ?? 0;
		const prev = out[out.length - 1];
		if (prev && s.t - prev.t < 60_000) out.pop();
		out.push({ t: s.t, pool: "all", unit: "USD", values });
	}
	return out;
}

export function PositionsChart({ addresses, pool }: { addresses: string[]; pool: string }) {
	const key = addresses.join(",");
	const [version, setVersion] = useState(0);
	useEffect(() => {
		const bump = () => setVersion((v) => v + 1);
		window.addEventListener(CHANGED, bump);
		return () => window.removeEventListener(CHANGED, bump);
	}, []);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const snaps = useMemo(() => readPositions(addresses), [key, version]);
	const rows = pool === "all" ? combined(snaps) : snaps.filter((s) => s.pool === pool);
	const unit = pool === "all" ? "USD" : (rows[0]?.unit ?? "");
	// A position holds its value until the next read, so carry the last one to
	// now: one snapshot already draws a band instead of three lone dots.
	const now = Date.now();
	const last = rows[rows.length - 1];
	// Always end on "now", and keep at least ten minutes of width so a snapshot
	// taken seconds ago still draws as a band rather than a single invisible point.
	const end = last ? Math.max(now, last.t + 10 * 60_000) : now;
	const points = last ? [...rows, { ...last, t: end }] : rows;
	// Under a couple of days there is only one or two dates to show: label the
	// ends instead of letting the axis repeat the same day on every tick.
	const short = points.length ? end - points[0].t < 2 * 864e5 : false;

	const money = (v: number) =>
		unit === "USD"
			? `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
			: `${v.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${unit}`;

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
				formatter: (items: { marker: string; seriesName: string; value: [number, number] }[]) => {
					if (!items.length) return "";
					const when = new Date(items[0].value[0]).toLocaleString("en-US", {
						month: "short",
						day: "numeric",
						hour: "2-digit",
						minute: "2-digit",
					});
					const total = items.reduce((sum, i) => sum + (i.value[1] ?? 0), 0);
					const row = (left: string, right: string, bold = false) =>
						`<div style="display:flex;justify-content:space-between;gap:16px${bold ? ";font-weight:600" : ""}"><span>${left}</span><span>${right}</span></div>`;
					return [
						`<div style="color:${p.muted};margin-bottom:4px">${when}</div>`,
						...items.map((i) => row(`${i.marker}${i.seriesName}`, money(i.value[1]))),
						`<div style="border-top:1px solid ${p.line};margin-top:6px;padding-top:6px">${row("Total", money(total), true)}</div>`,
					].join("");
				},
			},
			xAxis: {
				type: "time",
				min: points[0]?.t,
				max: end,
				axisLine: { lineStyle: { color: p.line } },
				axisTick: { show: false },
				splitNumber: short ? 1 : window.innerWidth < 560 ? 3 : 5,
				axisLabel: {
					color: p.muted,
					fontFamily: p.mono,
					fontSize: 11,
					hideOverlap: true,
					// Short history: one date at the start, not the same day on every tick.
					formatter: short ? (v: number, i: number) => (i === 0 ? dateLabel(v) : "") : dateLabel,
					showMinLabel: true,
				},
			},
			yAxis: {
				type: "value",
				axisLabel: {
					color: p.muted,
					fontFamily: p.mono,
					fontSize: 11,
					formatter: (v: number) => (unit === "USD" ? `$${compact(v)}` : compact(v)),
				},
				splitLine: { lineStyle: { color: p.line, type: "dashed", opacity: 0.6 } },
			},
			dataZoom: [{ type: "inside" }],
			series: ORDER.map((id) => ({
				name: TRANCHES[id].name,
				type: "line",
				stack: "total",
				step: "end",
				showSymbol: false,
				data: points.map((r) => [r.t, r.values[id] ?? 0]),
				lineStyle: { width: 1.5, color: p.tranche[id] },
				itemStyle: { color: p.tranche[id] },
				areaStyle: { color: p.tranche[id], opacity: 0.22 },
				emphasis: { focus: "series" },
			})),
		}),
		[rows, unit],
	);

	if (!rows.length) {
		// Same box as the chart, so switching to a pool with no deposit does not jump.
		return (
			<>
				<div className={`${css.emptyBox} ${css.positionsEmpty}`} style={{ height: POSITIONS_HEIGHT }}>
					<p className={css.note}>
						No positions in{" "}
						{pool === "all" ? "any pool" : (POOLS.find((p) => p.id === pool)?.label ?? "this pool")} yet.
						<br />
						<a href="#/">Open the app</a> to make a deposit; its value is tracked here over time.
					</p>
				</div>
				<p className={css.foot}>Recorded in this browser each time the app reads your positions.</p>
			</>
		);
	}

	return (
		<>
			<EChart build={build} height={POSITIONS_HEIGHT} label="Your positions over time" />
			<p className={css.foot}>Recorded in this browser each time the app reads your positions.</p>
		</>
	);
}
