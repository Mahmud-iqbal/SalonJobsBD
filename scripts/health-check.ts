import { getPrisma } from "../server/db/prisma";

export interface HealthStatus {
	status: "healthy" | "unhealthy";
	db: "connected" | "disconnected";
	timestamp: string;
}

export async function checkHealth(): Promise<HealthStatus> {
	const timestamp = new Date().toISOString();

	try {
		const prisma = await getPrisma();
		await prisma.$queryRaw`SELECT 1`;
		return { status: "healthy", db: "connected", timestamp };
	} catch {
		return { status: "unhealthy", db: "disconnected", timestamp };
	}
}

if (import.meta.main) {
	const result = await checkHealth();
	console.log(JSON.stringify(result, null, 2));
	process.exit(result.status === "healthy" ? 0 : 1);
}
