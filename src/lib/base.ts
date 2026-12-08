import type { Mandate } from "./config.ts";
import type { EvmPoolContracts } from "./evm.ts";

export const MSFT: EvmPoolContracts = {
	chain: "base",
	vault: "0xF0cE54781BC29B1FF60915d006628ffeDB5b093C",

	asset: "0xB200000000000000000000Ab99cFa739E253872B",
	trancheTokens: [
		"0x10e20a806F55E8C48771F5b59bdbB227fC5FCbaC", // jrMSFT
		"0xb560Ee3cFbb03910D2cEf6453BEE4B856D7d5B42", // mlMSFT
		"0xA9F4A807D2d3D7D7201b493e41265a5a57A0e739", // srMSFT
	],
};

export const MSFT_MANDATE: Mandate = {
	maxLossBps: 0,
	withdrawDelay: 345600, // 4 days: stock feeds don't update on weekends
	seniorFeeBps: 0,
	seniorFeeToMezzBps: 0,
	mezzFeeBps: 0,
	seniorRateBps: 600,
	mezzRateBps: 1000,
	weights: [20, 20, 60],
	minDeposit: (10n ** 18n * 10n).toString(),
};

export const NVDA: EvmPoolContracts = {
	chain: "base",
	vault: "0xaE2746ec22EF9D5821B29AD201fCabcDd5ACF0ea",

	asset: "0xb20000000000000000000078ee7ce2fE4908108C",
	trancheTokens: [
		"0x2Ea7A03B0643449a3FE5a4B8101B650a2db7aDf5", // jrNVDA
		"0xEF317Ed9383B0A814356bCbA9140D89720ee1DB5", // mlNVDA
		"0xdb148b3DB6f34F44358540C6f780cDa412470044", // srNVDA
	],
};

export const NVDA_MANDATE: Mandate = {
	maxLossBps: 0,
	withdrawDelay: 345600,
	seniorFeeBps: 0,
	seniorFeeToMezzBps: 0,
	mezzFeeBps: 0,
	seniorRateBps: 700,
	mezzRateBps: 1200,
	weights: [30, 30, 40],
	minDeposit: (10n ** 18n * 10n).toString(),
};
