import { useEffect, useRef } from "react";
import { setMetricsUser, trackMetrics } from "./useMetricsTracker.ts";
import { resetMixpanelUser, setupMixpanelUser } from "../lib/analytics/setupMixpanel.ts";

/** Keeps the analytics user in step with the connected wallet. */
export const useAnalyticsUser = (address: string | null, chain: string) => {
	const prev = useRef<string | null>(null);

	useEffect(() => {
		if (address === prev.current) return;
		if (address) {
			setMetricsUser(address);
			setupMixpanelUser(address, chain);
			trackMetrics({ eventMessage: "Wallet connected", chain });
		} else if (prev.current) {
			trackMetrics({ eventMessage: "Wallet disconnected", chain });
			setMetricsUser(null);
			resetMixpanelUser();
		}
		prev.current = address;
	}, [address, chain]);
};
