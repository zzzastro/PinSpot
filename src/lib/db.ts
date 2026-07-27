import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  let text = strings[0];
  const params: unknown[] = [];
  for (let i = 0; i < values.length; i++) {
    text += `$${params.length + 1}${strings[i + 1]}`;
    params.push(values[i]);
  }
  return { text, values: params };
}

export async function query<T = any>(
  query: { text: string; values: unknown[] }
): Promise<T[]> {
  const result = await pool.query(query);
  return result.rows as T[];
}

export async function queryOne<T = unknown>(
  query: { text: string; values: unknown[] }
): Promise<T | null> {
  const result = await pool.query(query);
  return (result.rows[0] as T) ?? null;
}
