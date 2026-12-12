import css from "./Footer.module.css";

const AUDIT_PDF = `${import.meta.env.BASE_URL}resu-pre-audit.pdf`;

const LINKS = [
	{ href: "#/docs", label: "Docs" },
	{ href: "#/terms", label: "Terms of Service" },
	{ href: "#/privacy", label: "Privacy Policy" },
] as const;

export function Footer() {
	return (
		<footer className={css.footer}>
			<nav className={css.links} aria-label="Legal">
				{LINKS.map((link) => (
					<a key={link.href} className={css.link} href={link.href}>
						{link.label}
					</a>
				))}
				<a
					className={css.link}
					href={AUDIT_PDF}
					target="_blank"
					rel="noreferrer"
				>
					Audit
					<span className={css.ext}>PDF</span>
				</a>
			</nav>
			<span className={css.copy}>&copy; 2026 Resu</span>
		</footer>
	);
}
