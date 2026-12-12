import { useState } from "react";
import { useTheme } from "../../hooks/useTheme.ts";
import chip from "../PoolControls/PoolControls.module.css";
import css from "./Account.module.css";

const OPTIONS = [
	{ id: "current", label: "Current", light: ["var(--senior)", "var(--mezz)", "var(--junior)"], dark: ["var(--senior)", "var(--mezz)", "var(--junior)"] },
	{ id: "violet", label: "Violet scale", light: ["#4b3a9e", "#8a5bff", "#c9a8ff"], dark: ["#c9b8ff", "#9b72ff", "#6b4fd8"] },
	{ id: "lavender", label: "Lavender → peach", light: ["#6c5ce7", "#b06fd8", "#ee8f7a"], dark: ["#9d91ff", "#cf94f0", "#ffaa95"] },
	{ id: "muted", label: "Muted natural", light: ["#7f9c8a", "#c4a06a", "#c47a82"], dark: ["#9fbfaa", "#d8b783", "#e0959c"] },
	{ id: "graphite", label: "Graphite + violet", light: ["#6f6a60", "#8a5bff", "#e0795a"], dark: ["#a8a297", "#a684ff", "#f08f72"] },
];

/** Temporary: compare chart palettes live before picking one. */
export function PalettePicker() {
	const theme = useTheme();
	const [on, setOn] = useState(() => document.documentElement.dataset.chart ?? "current");

	function pick(id: string) {
		if (id === "current") delete document.documentElement.dataset.chart;
		else document.documentElement.dataset.chart = id;
		setOn(id);
		window.dispatchEvent(new Event("resu-chart-palette"));
	}

	return (
		<div className={css.poolHead}>
			<h2 className={css.cardTitle}>Chart palette (preview)</h2>
			<div className={css.pools} role="radiogroup" aria-label="Chart palette">
				{OPTIONS.map((o) => (
					<button
						key={o.id}
						type="button"
						role="radio"
						aria-checked={on === o.id}
						className={`${chip.block} ${on === o.id ? chip.on : ""}`}
						onClick={() => pick(o.id)}
					>
						<span className={css.swatches}>
							{o[theme].map((c) => (
								<i key={c} style={{ background: c }} />
							))}
						</span>
						{o.label}
					</button>
				))}
			</div>
		</div>
	);
}
