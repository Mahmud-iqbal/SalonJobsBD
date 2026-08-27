"use server";

import { getPrisma } from "@server/db/prisma";
import {
	DEFAULT_LOCALE,
	isValidLocale,
	type Locale,
	SUPPORTED_LOCALES,
} from "@shared/i18n/config";

export function getSupportedLocales(): readonly Locale[] {
	return SUPPORTED_LOCALES;
}

export async function getUserLocale(userId: string): Promise<Locale> {
	const prisma = await getPrisma();
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: { locale: true },
	});
	if (!user || !isValidLocale(user.locale)) {
		return DEFAULT_LOCALE;
	}
	return user.locale;
}

export async function setUserLocale(
	userId: string,
	locale: Locale,
): Promise<{ success: boolean; locale: Locale }> {
	if (!isValidLocale(locale)) {
		throw new Error("Invalid locale");
	}
	const prisma = await getPrisma();
	await prisma.user.update({
		where: { id: userId },
		data: { locale },
	});
	return { success: true, locale };
}
