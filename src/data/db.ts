import { Pool } from 'pg';
import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzleNode, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

type Db = NodePgDatabase<typeof schema>;

let pool: Pool | undefined;
let instancia: Db | undefined;

export function getDb(): Db {
  if (instancia) return instancia;

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta la variable DATABASE_URL');

  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    pool ??= new Pool({ connectionString: url });
    instancia = drizzleNode(pool, { schema });
  } else {
    instancia = drizzleNeon(neon(url), { schema }) as unknown as Db;
  }

  return instancia;
}
