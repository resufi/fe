import { useEffect, useState } from "react";

const QUERY = "(max-width: 560px)";

const matches = () =>
	typeof window !== "undefined" &&
	typeof window.matchMedia === "function" &&
	window.matchMedia(QUERY).matches;

/** True on phone-width screens, where the home page uses the compact layout. */
export function useMobile(): boolean {
	const [mobile, setMobile] = useState(matches);
	useEffect(() => {
		if (typeof window.matchMedia !== "function") return;
		const mq = window.matchMedia(QUERY);
		const on = () => setMobile(mq.matches);
		mq.addEventListener("change", on);
		return () => mq.removeEventListener("change", on);
	}, []);
	return mobile;
}
