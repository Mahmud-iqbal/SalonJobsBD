import type { Locale } from "./config";
import { DEFAULT_LOCALE } from "./config";
import bn from "./locales/bn.json";
import en from "./locales/en.json";

const locales: Record<Locale, Record<string, string>> = {
	en,
	bn,
};

export function t(locale: Locale, key: string): string {
	const translations = locales[locale];
	if (translations && key in translations) {
		return translations[key] as string;
	}
	const fallback = locales[DEFAULT_LOCALE];
	if (fallback && key in fallback) {
		return fallback[key] as string;
	}
	return key;
}
