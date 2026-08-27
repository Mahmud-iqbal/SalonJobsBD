import { getAuth } from "@server/auth/index";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

export const getSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const headers = getRequestHeaders();
		const auth = await getAuth();
		const session = await auth.api.getSession({ headers });
		return session;
	},
);

export const ensureSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const headers = getRequestHeaders();
		const auth = await getAuth();
		const session = await auth.api.getSession({ headers });

		if (!session) {
			throw new Error("UNAUTHENTICATED");
		}

		return session;
	},
);
