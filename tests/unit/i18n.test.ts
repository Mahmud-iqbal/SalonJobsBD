import { describe, expect, test } from "bun:test";
import {
	DEFAULT_LOCALE,
	isValidLocale,
	type Locale,
	SUPPORTED_LOCALES,
} from "../../shared/i18n/config";
import { t } from "../../shared/i18n/index";
import bn from "../../shared/i18n/locales/bn.json";
import en from "../../shared/i18n/locales/en.json";

describe("i18n", () => {
	test("English translations exist for all keys", () => {
		expect(Object.keys(en).length).toBeGreaterThan(0);
		for (const key of Object.keys(en)) {
			expect(typeof (en as Record<string, unknown>)[key]).toBe("string");
		}
	});

	test("Bengali translations exist for all keys", () => {
		for (const key of Object.keys(en)) {
			expect(key in bn).toBe(true);
		}
	});

	test("t() returns correct English translation", () => {
		expect(t("en", "auth.login")).toBe("Log In");
		expect(t("en", "common.save")).toBe("Save");
		expect(t("en", "jobs.post_job")).toBe("Post a Job");
	});

	test("t() returns correct Bengali translation", () => {
		expect(t("bn", "auth.login")).toBe("লগ ইন");
		expect(t("bn", "common.save")).toBe("সংরক্ষণ");
		expect(t("bn", "jobs.post_job")).toBe("চাকরি পোস্ট করুন");
	});

	test("t() falls back to English for missing keys", () => {
		expect(t("bn", "nonexistent.key")).toBe("nonexistent.key");
		expect(t("en", "nonexistent.key")).toBe("nonexistent.key");
	});

	test("isValidLocale validates correctly", () => {
		expect(isValidLocale("en")).toBe(true);
		expect(isValidLocale("bn")).toBe(true);
		expect(isValidLocale("fr")).toBe(false);
		expect(isValidLocale("")).toBe(false);
	});

	test("SUPPORTED_LOCALES contains expected locales", () => {
		expect(SUPPORTED_LOCALES).toContain("en");
		expect(SUPPORTED_LOCALES).toContain("bn");
		expect(SUPPORTED_LOCALES).toHaveLength(2);
	});

	test("DEFAULT_LOCALE is en", () => {
		expect(DEFAULT_LOCALE).toBe("en");
	});

	test("t() handles all translation keys without error", () => {
		const keys = Object.keys(en) as Array<keyof typeof en>;
		for (const key of keys) {
			const enResult = t("en", key);
			const bnResult = t("bn", key);
			expect(typeof enResult).toBe("string");
			expect(typeof bnResult).toBe("string");
			expect(enResult.length).toBeGreaterThan(0);
			expect(bnResult.length).toBeGreaterThan(0);
		}
	});

	test("locale type is correctly typed", () => {
		const locale: Locale = "en";
		expect(SUPPORTED_LOCALES.includes(locale)).toBe(true);
	});
});
