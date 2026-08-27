import pg from "pg";
import { DEFAULT_SKILLS } from "../shared/constants/skills";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
	console.error(
		"seed: DATABASE_URL is not set — copy .env.example to .env first",
	);
	process.exit(1);
}

const pool = new pg.Pool({ connectionString });

try {
	const result = await pool.query("SELECT current_database() AS db");
	console.log(`seed: connected to database "${result.rows[0].db}"`);

	// Upsert skills taxonomy
	const inserted = await pool.query(`
		INSERT INTO "Skill" ("id", "name", "category", "icon")
		SELECT
			'${DEFAULT_SKILLS.map((_s, i) => `skill_${i + 1}`).join("','")}',
			name, category, NULL
		FROM (VALUES
			${DEFAULT_SKILLS.map((s) => `('${s.name.replace(/'/g, "''")}', '${s.category}')`).join(",\n			")}
		) AS v(name, category)
		ON CONFLICT ("name") DO NOTHING
	`);

	const count = await pool.query('SELECT COUNT(*)::int AS count FROM "Skill"');
	console.log(
		`seed: ${count.rows[0].count} skills in database (${inserted.rowCount} newly inserted)`,
	);
} finally {
	await pool.end();
}
