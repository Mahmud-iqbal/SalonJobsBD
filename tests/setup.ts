process.env.NODE_ENV = "test";
process.env.DATABASE_URL ??=
	"postgresql://placeholder:placeholder@localhost:5432/placeholder";
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.BETTER_AUTH_SECRET ??= "test-only-secret-value-not-real";

process.env.TEST_SETUP_LOADED = "1";
