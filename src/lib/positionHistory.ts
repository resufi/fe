/**
 * There is no indexer yet, so a wallet's position history is recorded in the
 * browser: each time the app reads the wallet's positions it stores one
 * snapshot per pool, at most once an hour. The chart grows from the first
 * visit onward.
 */

export type PositionSnapshot = {
	t: number;
	pool: string;
	unit: string;
	/** Position value per tranche, indexed by tranche id, in display units. */
	values: number[];
	/** Same split in USD, when a price was known at record time. */
	usd?: number[];
};

const KEY = "resu_position_history";
/** Fired on window whenever a snapshot is stored, so charts can redraw. */
export const CHANGED = "resu-positions";
const GAP_MS = 60 * 60 * 1000;
const LIMIT = 2000;

type Store = Record<string, PositionSnapshot[]>;

function load(): Store {
	try {
		return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store;
	} catch {
		return {};
	}
}

export function recordPositions(address: string, snap: PositionSnapshot): void {
	const store = load();
	const list = store[address] ?? [];
	const last = [...list].reverse().find((s) => s.pool === snap.pool);
	const same =
		last &&
		last.values.every((v, i) => Math.abs(v - (snap.values[i] ?? 0)) < 1e-9) &&
		(!snap.usd || !!last.usd);
	if (last && snap.t - last.t < GAP_MS && same) return;
	if (!last && snap.values.every((v) => v === 0)) return;

	list.push(snap);
	store[address] = list.slice(-LIMIT);
	try {
		localStorage.setItem(KEY, JSON.stringify(store));
		window.dispatchEvent(new Event(CHANGED));
	} catch {
		/* storage full or blocked: history just doesn't grow */
	}
}

export function readPositions(addresses: string[]): PositionSnapshot[] {
	const store = load();
	return addresses.flatMap((a) => store[a] ?? []).sort((a, b) => a.t - b.t);
}
