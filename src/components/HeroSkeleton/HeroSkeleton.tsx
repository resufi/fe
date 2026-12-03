import type { ReactNode } from "react";
import { TRANCHES } from "../../lib/config.ts";
import type { PoolKind } from "../../lib/pools.ts";
import { rateCaption } from "../Waterfall/Waterfall.tsx";
import wf from "../Waterfall/Waterfall.module.css";
import css from "./HeroSkeleton.module.css";

const Ghost = ({ children }: { children: ReactNode }) => (
	<span className={css.ghost}>{children}</span>
);

export const HeroSkeleton = ({
	controls,
	prompt,
	kind = "fee",
	empty = false,
	asset = "",
	priceFeed,
}: {
	controls?: ReactNode;
	prompt?: string;
	kind?: PoolKind;
	empty?: boolean;
	asset?: string;
	priceFeed?: "chainlink";
}) => {
	return (
		<div data-skeleton aria-busy="true" aria-label="Loading pool">
			<div className={css.hero}>
				<section className={wf.wf}>
					<header className={wf.head}>
						{controls}
						<div className={wf.headline}>
							<h2 className={wf.title}>
								<Ghost>Risk tiers — protected on top, a loss hits the bottom first</Ghost>
							</h2>
							{!empty && (
								<span className="muted small">
									<Ghost>0.00 {asset} pooled</Ghost>
								</span>
							)}
						</div>
					</header>

					<div className={wf.stack}>
						{[2, 1, 0].map((id) => (
							<div key={id} className={wf.band}>
								<span>
									<span className={wf.name}>
										<Ghost>{TRANCHES[id].name}</Ghost>{" "}
										<span className="small">
											<Ghost>· {TRANCHES[id].tech}</Ghost>
										</span>
									</span>
									<span className={wf.order}>
										<Ghost>{TRANCHES[id].order}</Ghost>
									</span>
								</span>
								<span className={wf.figures}>
									{kind === "fee" && id === 0 ? (
										<span className={`${wf.rate} ${wf.rateWord}`}>
											<Ghost>highest yield</Ghost>
										</span>
									) : (
										<span className={`${wf.rate} num`}>
											<Ghost>+0.0%</Ghost>
										</span>
									)}
									<span className={wf.caption}>
										<Ghost>{rateCaption(id, kind)}</Ghost>
									</span>
									<span className={`${wf.pool} num`}>
										<Ghost>0 USD</Ghost>
									</span>
								</span>
							</div>
						))}
					</div>

					{empty ? (
						<p className="muted small">
							<Ghost>
								No deposits yet — be the first. Your deposit sets the starting mix.
							</Ghost>
						</p>
					) : kind === "coupon" ? (
						<p className={wf.capNote}>
							<Ghost>
								Your tier's value tracks the pool live. Aggressive absorbs a drop
								first, then Balanced, and Protected only if both are used up.
							</Ghost>
						</p>
					) : (
						<div className={wf.cap}>
							<div className={wf.bar} />
							<p className={wf.capNote}>
								<Ghost>Loss buffer: 0.00. A loss larger than this is rejected outright.</Ghost>
							</p>
						</div>
					)}

					{priceFeed === "chainlink" && (
						<p className={wf.feed}>
							<Ghost>Prices provided by ⬡ Chainlink</Ghost>
						</p>
					)}
				</section>

				<div className={css.side}>
					{prompt ? (
						<p className={css.prompt}>
							<Ghost>{prompt}</Ghost>
						</p>
					) : (
						<div className={css.panel}>
							<div className={css.line} style={{ width: "55%" }} />
							<div className={css.input} />
							<div className={css.button} />
							<div className={css.line} style={{ width: "70%" }} />
						</div>
					)}
				</div>
			</div>

			<div className={css.details}>
				<div className={css.line} style={{ width: "190px" }} />
			</div>
		</div>
	);
};
