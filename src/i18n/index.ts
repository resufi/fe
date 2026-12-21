import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next, useTranslation } from "react-i18next";
import en from "./locales/en.json";
import es from "./locales/es.json";
import ru from "./locales/ru.json";
import zh from "./locales/zh.json";

export type Lang = "en" | "es" | "zh" | "ru";

export const LANGS: { id: Lang; label: string; short: string }[] = [
	{ id: "en", label: "English", short: "EN" },
	{ id: "es", label: "Español", short: "ES" },
	{ id: "zh", label: "中文", short: "中文" },
	{ id: "ru", label: "Русский", short: "RU" },
];

void i18n
	.use(LanguageDetector)
	.use(initReactI18next)
	.init({
		resources: {
			en: { translation: en },
			es: { translation: es },
			ru: { translation: ru },
			zh: { translation: zh },
		},
		fallbackLng: "en",
		supportedLngs: LANGS.map((l) => l.id),
		nonExplicitSupportedLngs: true,
		load: "languageOnly",
		keySeparator: false,
		nsSeparator: false,
		returnEmptyString: false,
		interpolation: { escapeValue: false, prefix: "{", suffix: "}" },
		detection: {
			order: ["localStorage", "navigator"],
			lookupLocalStorage: "resu_lang",
			caches: ["localStorage"],
		},
	});

const sync = (lng: string) => {
	document.documentElement.lang = lng;
};
sync(i18n.resolvedLanguage ?? "en");
i18n.on("languageChanged", sync);

export const t = (text: string, vars?: Record<string, string | number>): string =>
	i18n.t(text, vars) as string;

export const getLang = (): Lang => (i18n.resolvedLanguage ?? "en") as Lang;

export const setLang = (lang: Lang) => void i18n.changeLanguage(lang);

export function useLang(): Lang {
	const { i18n: inst } = useTranslation();
	return (inst.resolvedLanguage ?? "en") as Lang;
}

export function locale(): string {
	const l = getLang();
	return l === "zh" ? "zh-CN" : l === "es" ? "es-ES" : l === "ru" ? "ru-RU" : "en-US";
}

export default i18n;
