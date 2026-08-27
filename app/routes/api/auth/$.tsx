import { getAuth } from "@server/auth/index";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/$")({
	server: {
		handlers: {
			GET: async ({ request }: { request: Request }) => {
				const auth = await getAuth();
				return await auth.handler(request);
			},
			POST: async ({ request }: { request: Request }) => {
				const auth = await getAuth();
				return await auth.handler(request);
			},
		},
	},
});
