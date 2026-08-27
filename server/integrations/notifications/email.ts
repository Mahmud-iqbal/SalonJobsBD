import { createLogger } from "@server/observability/logger";

const log = createLogger({ component: "email" });

export interface SendEmailInput {
	to: string;
	subject: string;
	text: string;
	html?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
	const env = (() => {
		try {
			return import("@shared/schemas/env").then((m) => m.getEnv());
		} catch {
			return null;
		}
	})();

	const resolvedEnv = await env;

	if (!resolvedEnv?.RESEND_API_KEY) {
		log.info("email skipped (no RESEND_API_KEY)", {
			to: input.to,
			subject: input.subject,
		});
		return;
	}

	const { Resend } = await import("resend");
	const resend = new Resend(resolvedEnv.RESEND_API_KEY);

	const from =
		resolvedEnv.EMAIL_FROM ?? "SalonJobsBD <no-reply@salonjobsbd.com>";

	try {
		await resend.emails.send({
			from,
			to: input.to,
			subject: input.subject,
			text: input.text,
			...(input.html ? { html: input.html } : {}),
		});
		log.info("email sent", { to: input.to, subject: input.subject });
	} catch (error) {
		log.error("email send failed", {
			to: input.to,
			subject: input.subject,
			error: String(error),
		});
	}
}
