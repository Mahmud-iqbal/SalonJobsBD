const MAX_STRING_LENGTH = 10_000;

export function sanitizeString(input: string): string {
	let result = input.replace(/\0/g, "");
	result = result.trim();
	if (result.length > MAX_STRING_LENGTH) {
		result = result.slice(0, MAX_STRING_LENGTH);
	}
	return result;
}

export function sanitizeHtml(input: string): string {
	return input
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#x27;");
}

const BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;

export function validatePhoneNumber(phone: string): boolean {
	return BD_PHONE_REGEX.test(phone.replace(/\s|-/g, ""));
}
