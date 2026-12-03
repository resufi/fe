import type { CategoryId } from "../../lib/categories.ts";
import { CATEGORIES } from "../../lib/categories.ts";
import css from "./CategoryGrid.module.css";

type Props = {
	active: CategoryId;
	onPick: (id: CategoryId) => void;
};

/**
 * The front door: choose an asset class, not a chain.
 *
 * Chain is a detail of where the asset runs; a person looking for stocks starts
 * here and never has to know the underlying network.
 */
export function CategoryGrid({ active, onPick }: Props) {
	return (
		<div
			className={css.grid}
			role="radiogroup"
			aria-label="Asset type"
			data-tour="categories"
		>
			{CATEGORIES.map((c) => (
				<button
					key={c.id}
					type="button"
					role="radio"
					className={`${css.card} ${active === c.id ? css.on : ""}`}
					aria-checked={active === c.id}
					onClick={() => onPick(c.id)}
				>
					{c.label}
				</button>
			))}
		</div>
	);
}
