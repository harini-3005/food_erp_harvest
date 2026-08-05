import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

/**
 * Creates and exports a PostgreSQL connection pool configured for
 * Drizzle ORM and direct database management tools like pgAdmin 4.
 */
export const createPool = () => {
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    const isDisableOrSocket = dbUrl.includes('sslmode=disable') || dbUrl.includes('/cloudsql/') || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');
    const isRequire = dbUrl.includes('sslmode=require') || dbUrl.includes('ssl=true') || process.env.PGSSL === 'true';
    const useSsl = isRequire || (!isDisableOrSocket && process.env.NODE_ENV === 'production' && !dbUrl.startsWith('postgresql://postgres:'));

    return new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 5000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return new Pool({
    host: process.env.SQL_HOST || process.env.PGHOST || 'localhost',
    user: process.env.SQL_USER || process.env.PGUSER || 'postgres',
    password: process.env.SQL_PASSWORD || process.env.PGPASSWORD || '',
    database: process.env.SQL_DB_NAME || process.env.PGDATABASE || 'postgres',
    port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
    connectionTimeoutMillis: 2000,
  });
};

export const pool = createPool();

pool.on('error', (err) => {
  console.warn('PostgreSQL Pool Connection Notice (offline/fallback mode active):', err.message);
});

export const db = drizzle(pool, { schema });
