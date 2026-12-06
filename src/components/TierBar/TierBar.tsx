import type { TierState } from "../../hooks/useTier.ts";
import css from "./TierBar.module.css";

function note(state: TierState): string {
	if (!state.connected) return "Connect a wallet to start";
	if (state.loading || state.deposited === null) return "Reading your deposits";
	const { next } = state.progress;
	if (!next) return "Top tier reached";
	return `${Math.floor(state.deposited)}/${next.at} to ${next.name}`;
}

export const TierBar = ({ state }: { state: TierState }) => {
	const { tier, ratio } = state.progress;
	const known = state.connected && !state.loading && state.deposited !== null;

	return (
		<section className={css.wrap} aria-label="Your tier" data-tier>
			<header className={css.head}>
				<span className={css.name}>
					<span className={css.caption}>Tier</span>
					{tier.name}
				</span>
				<span className={css.note}>{note(state)}</span>
			</header>

			<div
				className={css.track}
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={known ? Math.round(ratio * 100) : 0}
				aria-valuetext={`${tier.name}, ${Math.round(ratio * 100)} percent to the next tier`}
			>
				<div
					className={css.fill}
					style={{ transform: `scaleX(${known ? ratio : 0})` }}
				/>
			</div>
		</section>
	);
};
