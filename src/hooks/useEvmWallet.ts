import { useCallback, useEffect, useMemo, useState } from "react";
import type { EvmChainParams } from "../lib/evm.ts";
import {
	discover,
	legacyProvider,
	SUGGESTED,
	type DiscoveredWallet,
	type Eip1193,
} from "../lib/evmWallets.ts";
import { connectEvmWalletConnect, projectId } from "../lib/evmWalletConnect.ts";

const REMEMBER_KEY = "resu:evm-wallet";

export type EvmEntry = {
	id: string;
	name: string;
	icon: string;
	installed: boolean;

	url?: string;
};

export type EvmWallet = {
	address: string | null;
	chainId: number | null;

	wrongChain: boolean;
	entries: EvmEntry[];
	connecting: string | null;
	remembered: string | null;
	error: string | null;
	connect: (id: string) => Promise<void>;
	disconnect: () => Promise<void>;
	switchChain: () => Promise<void>;

	chainName: string;
	send: (to: string, data: string) => Promise<string>;
};

const WC = "walletconnect";

/** chainChanged arrives in different shapes: hex "0x2105" (injected), a decimal
 * string "8453", or CAIP "eip155:8453" (WalletConnect). Normalise all to a number. */
function parseChainId(raw: unknown): number | null {
	if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
	if (typeof raw !== "string") return null;
	const s = (raw.includes(":") ? raw.split(":").pop()! : raw).trim();
	try {
		const n = s.startsWith("0x") ? Number(BigInt(s)) : Number(s);
		return Number.isFinite(n) ? n : null;
	} catch {
		return null;
	}
}

export function useEvmWallet(target: EvmChainParams): EvmWallet {
	const [found, setFound] = useState<DiscoveredWallet[]>([]);
	const [active, setActive] = useState<{ id: string; provider: Eip1193 } | null>(null);
	const [wcDisconnect, setWcDisconnect] = useState<(() => Promise<void>) | null>(null);
	const [address, setAddress] = useState<string | null>(null);
	const [chainId, setChainId] = useState<number | null>(null);
	const [connecting, setConnecting] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const remembered =
		typeof localStorage === "undefined" ? null : localStorage.getItem(REMEMBER_KEY);

	useEffect(() => {
		return discover((w) =>
			setFound((prev) => (prev.some((p) => p.id === w.id) ? prev : [...prev, w])),
		);
	}, []);

	const entries = useMemo<EvmEntry[]>(() => {
		const installed = found.length > 0 ? found : ([legacyProvider()].filter(Boolean) as DiscoveredWallet[]);
		const list: EvmEntry[] = installed.map((w) => ({
			id: w.id,
			name: w.name,
			icon: w.icon,
			installed: true,
		}));

		if (projectId()) {
			list.push({ id: WC, name: "WalletConnect", icon: "", installed: true });
		}

		for (const s of SUGGESTED) {
			if (installed.some((w) => w.id === s.id || w.name === s.name)) continue;
			list.push({ id: s.id, name: s.name, icon: "", installed: false, url: s.url });
		}
		return list;
	}, [found]);

	const readChain = useCallback(async (p: Eip1193) => {
		const id = (await p.request({ method: "eth_chainId" })) as string;
		setChainId(Number(BigInt(id)));
	}, []);

	useEffect(() => {
		const p = active?.provider;
		if (!p?.on) return;
		const onAccounts = (...a: unknown[]) => setAddress((a[0] as string[])?.[0] ?? null);
		const onChain = (...a: unknown[]) => {
			const id = parseChainId(a[0]);
			if (id !== null) setChainId(id);
		};
		p.on("accountsChanged", onAccounts);
		p.on("chainChanged", onChain);
		return () => {
			p.removeListener?.("accountsChanged", onAccounts);
			p.removeListener?.("chainChanged", onChain);
		};
	}, [active]);

	const connect = useCallback(
		async (id: string) => {
			const entry = entries.find((e) => e.id === id);

			if (entry && !entry.installed) {
				globalThis.open?.(entry.url, "_blank", "noopener");
				return;
			}

			setConnecting(id);
			setError(null);
			try {
				if (id === WC) {
					const s = await connectEvmWalletConnect(target.chainId);
					setActive({ id, provider: s.provider });
					setWcDisconnect(() => s.disconnect);
					setAddress(s.address);
					// Take the chain from the session, not from eth_chainId: on
					// UniversalProvider that RPC reports an unset default (chain 1)
					// and would wrongly flag wrongChain even when on the target.
					setChainId(s.chainId);
				} else {
					const w = found.find((f) => f.id === id) ?? legacyProvider();
					if (!w) throw new Error("Wallet is no longer available");
					const accounts = (await w.provider.request({
						method: "eth_requestAccounts",
					})) as string[];
					setActive({ id, provider: w.provider });
					setAddress(accounts[0] ?? null);
					await readChain(w.provider);
				}
				localStorage?.setItem(REMEMBER_KEY, id);
			} catch (e) {
				setError(e instanceof Error ? e.message : "Connection rejected");
			} finally {
				setConnecting(null);
			}
		},
		[entries, found, readChain],
	);

	const disconnect = useCallback(async () => {
		if (wcDisconnect) await wcDisconnect().catch(() => undefined);
		setWcDisconnect(null);
		setActive(null);
		setAddress(null);
		setChainId(null);
		localStorage?.removeItem(REMEMBER_KEY);
	}, [wcDisconnect]);

	const switchChain = useCallback(async () => {
		const p = active?.provider;
		if (!p) return;
		try {
			await p.request({
				method: "wallet_switchEthereumChain",
				params: [{ chainId: target.chainIdHex }],
			});
		} catch (e) {
			if ((e as { code?: number })?.code !== 4902) throw e;
			await p.request({
				method: "wallet_addEthereumChain",
				params: [
					{
						chainId: target.chainIdHex,
						chainName: target.name,
						rpcUrls: [target.rpc],
						nativeCurrency: target.nativeCurrency,
						blockExplorerUrls: [target.explorer],
					},
				],
			});
		}
		await readChain(p);
	}, [active, readChain, target]);

	const send = useCallback(
		async (to: string, data: string): Promise<string> => {
			const p = active?.provider;
			if (!p || !address) throw new Error("Wallet is not connected");
			if (chainId !== target.chainId) {
				throw new Error(`Switch the wallet to ${target.name} first`);
			}
			const sendOnce = () =>
				p.request({
					method: "eth_sendTransaction",
					params: [{ from: address, to, data }],
				}) as Promise<string>;
			const missingChain = (e: unknown) =>
				(e instanceof Error ? e.message : "").includes("request() chainId");

			try {
				return await sendOnce();
			} catch (e) {
				if (!missingChain(e)) throw e;
				// WalletConnect session has no account on the target chain. Ask the
				// wallet to switch: WalletKit answers with a session_update that adds
				// the chain's accounts, after which the same request goes through.
				await p.request({
					method: "wallet_switchEthereumChain",
					params: [{ chainId: target.chainIdHex }],
				});
				try {
					return await sendOnce();
				} catch (e2) {
					if (missingChain(e2)) {
						throw new Error(
							`Your wallet session has no ${target.name} account. Disconnect and reconnect the wallet.`,
						);
					}
					throw e2;
				}
			}
		},
		[active, address, chainId, target],
	);

	return {
		address,
		chainId,
		wrongChain: address !== null && chainId !== null && chainId !== target.chainId,
		chainName: target.name,
		entries,
		connecting,
		remembered,
		error,
		connect,
		disconnect,
		switchChain,
		send,
	};
}
