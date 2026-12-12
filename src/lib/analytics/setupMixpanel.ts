// Core build: no session recorder, so it does not add ~100 KB gzip to the main chunk.
import mixpanel, { type Config } from "mixpanel-browser/dist/mixpanel-core.cjs.js";
import { env } from "../env.ts";

const MIXPANEL_TOKEN = env("VITE_MIXPANEL_TOKEN");

/** Whether events leave the browser. Off without a token, and in dev unless asked for. */
export const ANALYTICS_ENABLED =
	!!MIXPANEL_TOKEN && (!import.meta.env.DEV || env("VITE_ANALYTICS_IN_DEV") === "true");

export const setupMixpanel = (): boolean => {
	if (!MIXPANEL_TOKEN) {
		if (!import.meta.env.DEV) console.warn("VITE_MIXPANEL_TOKEN is not set: analytics are off");
		return false;
	}
	if (!ANALYTICS_ENABLED) return false;

	mixpanel.init(MIXPANEL_TOKEN, {
		// The project lives in the EU data residency region.
		api_host: "https://api-eu.mixpanel.com",
		debug: import.meta.env.DEV,
		stop_utm_persistence: true,
		autocapture: { pageview: false, click: false },
	} as Partial<Config>);
	// Stamped on every event, autocapture included, to split app from landing.
	mixpanel.register({ source: "app" });
	return true;
};

/** Ties the anonymous visitor to a wallet once one connects. */
export const setupMixpanelUser = (address: string, chain: string) => {
	if (!ANALYTICS_ENABLED) return;
	try {
		if (mixpanel.get_distinct_id() !== address) mixpanel.identify(address);
		mixpanel.people.set({ wallet: address, chain });
		mixpanel.people.union({ chains: [chain] });
	} catch (error) {
		console.error("[analytics] identify failed:", error);
	}
};

export const resetMixpanelUser = () => {
	if (!ANALYTICS_ENABLED) return;
	try {
		mixpanel.reset();
	} catch {
		/* not initialised */
	}
};
