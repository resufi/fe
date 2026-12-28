export type PanelStatus = {
	label: string;
	disabled: boolean;
	busy: boolean;
	balance: bigint | null;
	decimals: bigint;
	symbol: string;
	canTopUp: boolean;
};

export type PanelHandle = { submit: () => void };

export function sameStatus(a: PanelStatus | null, b: PanelStatus | null): PanelStatus | null {
	if (!a || !b) return b;
	return a.label === b.label &&
		a.disabled === b.disabled &&
		a.busy === b.busy &&
		a.balance === b.balance &&
		a.decimals === b.decimals &&
		a.symbol === b.symbol &&
		a.canTopUp === b.canTopUp
		? a
		: b;
}

/** Hands a panel's amount, button and submit over to the hero card. */
export type HeroBind = {
	raw: string;
	onRawChange: (value: string) => void;
	onStatus: (s: PanelStatus) => void;
	submit: { current: (() => void) | null };
};
