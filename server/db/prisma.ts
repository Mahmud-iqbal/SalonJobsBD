import { PrismaPg } from "@prisma/adapter-pg";
import { getEnv } from "@shared/schemas/env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

type PrismaClient = import("./generated/prisma/client").PrismaClient;

async function createClient(): Promise<PrismaClient> {
	const { PrismaClient: Client } = await import("./generated/prisma/client");
	const env = getEnv();
	const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
	return new Client({ adapter });
}

export async function getPrisma(): Promise<PrismaClient> {
	if (!globalForPrisma.prisma) {
		globalForPrisma.prisma = await createClient();
	}
	return globalForPrisma.prisma;
}
