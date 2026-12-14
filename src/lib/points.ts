import { env } from "./env.ts";

export type AddressPoints = {
	rank: number;
	address: string;
	points: number;
	byToken: Record<string, number>;
};

export type PointsResult = {
	generatedAt: string | null;
	unit: string;
	totalPoints: number;
	holders: number;
	leaderboard: AddressPoints[];
};

const MICRO = 1_000_000;
const toPoints = (micro: string): number => Number(micro) / MICRO;

function apiBase(): string | null {
	const v = env("VITE_POINTS_API");
	return v ? v.replace(/\/+$/, "") : null;
}

type ApiLeaderboard = {
	entries: { rank: number; address: string; pointsMicro: string }[];
	total: number;
	asOf?: string;
};

type ApiPoints = {
	address: string;
	pointsMicro: string;
	rank: number;
	asOf?: string;
	pools?: { poolId: string; pointsMicro: string }[];
};

async function fetchApiPoints(base: string, address: string | null): Promise<PointsResult | null> {
	try {
		const [lbRes, meRes] = await Promise.all([
			fetch(`${base}/leaderboard?limit=100`, { cache: "no-store" }),
			address
				? fetch(`${base}/points?address=${encodeURIComponent(address)}`, { cache: "no-store" })
				: Promise.resolve(null),
		]);
		if (!lbRes.ok) return null;
		const lb = (await lbRes.json()) as ApiLeaderboard;
		const leaderboard: AddressPoints[] = (lb.entries ?? []).map((e) => ({
			rank: e.rank,
			address: e.address,
			points: toPoints(e.pointsMicro),
			byToken: {},
		}));
		let generatedAt = lb.asOf ?? null;
		let total = lb.total;
		if (meRes && meRes.ok) {
			const me = (await meRes.json()) as ApiPoints;
			const a = me.address.toLowerCase();
			const idx = leaderboard.findIndex((e) => e.address.toLowerCase() === a);
			const byToken: Record<string, number> = {};
			for (const p of me.pools ?? []) byToken[p.poolId] = toPoints(p.pointsMicro);
			const pts = toPoints(me.pointsMicro);
			if (idx >= 0) {
				leaderboard[idx] = { ...leaderboard[idx], points: pts, byToken };
			} else if (pts > 0) {
				leaderboard.push({ rank: me.rank, address: a, points: pts, byToken });
				if (leaderboard.length > total) total = leaderboard.length;
			}
			generatedAt = me.asOf ?? generatedAt;
		}
		return {
			generatedAt,
			unit: "points",
			totalPoints: leaderboard.reduce((s, e) => s + e.points, 0),
			holders: total,
			leaderboard,
		};
	} catch {
		return null;
	}
}

async function fetchStaticPoints(): Promise<PointsResult | null> {
	try {
		const url = `${import.meta.env.BASE_URL}points.json`.replace(/\/{2,}/g, "/");
		const res = await fetch(url, { cache: "no-cache" });
		if (!res.ok) return null;
		return (await res.json()) as PointsResult;
	} catch {
		return null;
	}
}

export async function fetchPoints(address?: string | null): Promise<PointsResult | null> {
	const base = apiBase();
	if (base) return fetchApiPoints(base, address ?? null);
	return fetchStaticPoints();
}

export function entryOf(result: PointsResult, address: string | null): AddressPoints | null {
	if (!address) return null;
	const a = address.toLowerCase();
	return result.leaderboard.find((e) => e.address.toLowerCase() === a) ?? null;
}

export const fmtPoints = (p: number): string =>
	p >= 1000 ? Math.round(p).toLocaleString("en-US") : p.toFixed(1);
