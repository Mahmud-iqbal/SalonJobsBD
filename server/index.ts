import { createLogger } from "@server/observability/logger";

type ServerEntry = { fetch: (request: Request) => Promise<Response> };

const serverModulePath = new URL("../dist/server/server.js", import.meta.url)
	.pathname;
const { default: serverEntry } = (await import(serverModulePath)) as {
	default: ServerEntry;
};

const log = createLogger({ component: "prod-server" });

if (!serverEntry || typeof serverEntry.fetch !== "function") {
	log.error(
		"dist/server/server.js does not export a fetch handler — run `bun run build` first",
	);
	process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);

Bun.serve({
	port,
	async fetch(request) {
		try {
			return await serverEntry.fetch(request);
		} catch (error) {
			log.error("unhandled request error", {
				error: String(error),
				path: new URL(request.url).pathname,
			});
			return new Response(
				JSON.stringify({
					ok: false,
					error: { code: "INTERNAL_ERROR", message: "Internal server error" },
				}),
				{
					status: 500,
					headers: { "content-type": "application/json" },
				},
			);
		}
	},
});

log.info("listening", { port });
