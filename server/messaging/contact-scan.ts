// ─── Contact pattern detection ───────────────────────────────────────

const PHONE_PATTERNS = [
	/\b\d{11}\b/g, // BD phone: 01XXXXXXXXX
	/\b\+?88\d{11}\b/g, // +8801XXXXXXXXX
	/\b0\d{2}[-\s]?\d{3,4}[-\s]?\d{4}\b/g, // formatted BD
];

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;

const URL_PATTERN = /\bhttps?:\/\/[^\s]+|www\.[^\s]+/gi;

const SOCIAL_PATTERNS = [
	/\b(facebook\.com|fb\.com)\/[^\s]+/gi,
	/\b(instagram\.com|ig\.me)\/[^\s]+/gi,
	/\b(whatsapp\.com|wa\.me)\/[^\s]+/gi,
	/\b(telegram\.me|t\.me)\/[^\s]+/gi,
	/(?:^|\s)@\w{3,}/g, // @handles
];

const OBFUSCATION_PATTERNS = [
	/\b\d{3}\s*[-.]?\s*\d{3,4}\s*[-.]?\s*\d{3,4}\b/g, // split numbers
	/\b(call|phone|whatsapp|contact)\s*(me|at|on|number|no)\b/gi,
];

export type ScanOutcome = "DELIVER" | "REDACT_AND_DELIVER" | "BLOCK_AND_REVIEW";

export type ContactScanResult = {
	outcome: ScanOutcome;
	phones: string[];
	emails: string[];
	urls: string[];
	socialHandles: string[];
	obfuscationFlags: string[];
};

export function scanMessageForContacts(content: string): ContactScanResult {
	const phones: string[] = [];
	const emails: string[] = [];
	const urls: string[] = [];
	const socialHandles: string[] = [];
	const obfuscationFlags: string[] = [];

	for (const pattern of PHONE_PATTERNS) {
		const matches = content.match(pattern);
		if (matches) phones.push(...matches);
	}

	const emailMatches = content.match(EMAIL_PATTERN);
	if (emailMatches) emails.push(...emailMatches);

	const urlMatches = content.match(URL_PATTERN);
	if (urlMatches) urls.push(...urlMatches);

	for (const pattern of SOCIAL_PATTERNS) {
		const matches = content.match(pattern);
		if (matches) socialHandles.push(...matches);
	}

	for (const pattern of OBFUSCATION_PATTERNS) {
		const matches = content.match(pattern);
		if (matches) obfuscationFlags.push(...matches);
	}

	phones.push(...phones); // deduplicate
	const uniquePhones = [...new Set(phones)];
	const uniqueEmails = [...new Set(emails)];
	const uniqueUrls = [...new Set(urls)];
	const uniqueSocial = [...new Set(socialHandles)];
	const uniqueObfuscation = [...new Set(obfuscationFlags)];

	if (
		uniquePhones.length > 0 ||
		uniqueEmails.length > 0 ||
		uniqueSocial.length > 0
	) {
		return {
			outcome: "BLOCK_AND_REVIEW",
			phones: uniquePhones,
			emails: uniqueEmails,
			urls: uniqueUrls,
			socialHandles: uniqueSocial,
			obfuscationFlags: uniqueObfuscation,
		};
	}

	if (uniqueObfuscation.length > 0 || uniqueUrls.length > 0) {
		return {
			outcome: "REDACT_AND_DELIVER",
			phones: uniquePhones,
			emails: uniqueEmails,
			urls: uniqueUrls,
			socialHandles: uniqueSocial,
			obfuscationFlags: uniqueObfuscation,
		};
	}

	return {
		outcome: "DELIVER",
		phones: [],
		emails: [],
		urls: [],
		socialHandles: [],
		obfuscationFlags: [],
	};
}

export function redactContent(
	content: string,
	scan: ContactScanResult,
): string {
	let redacted = content;

	for (const phone of scan.phones) {
		redacted = redacted.replaceAll(phone, "[PHONE REDACTED]");
	}
	for (const email of scan.emails) {
		redacted = redacted.replaceAll(email, "[EMAIL REDACTED]");
	}
	for (const social of scan.socialHandles) {
		redacted = redacted.replaceAll(social, "[CONTACT REDACTED]");
	}

	return redacted;
}
