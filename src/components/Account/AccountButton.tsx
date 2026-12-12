import css from "../TourButton/TourButton.module.css";

export function AccountButton() {
	return (
		<a className={css.button} href="#/account" aria-label="Your account">
			<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="8.6" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
				<path
					d="M5 19.4c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
				/>
			</svg>
		</a>
	);
}
