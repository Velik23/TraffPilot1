import path from 'node:path'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
  datasource: {
    // Function form — evaluated after Prisma loads .env
    url: () => process.env.DATABASE_URL!,
  },
  migrate: {
    async adapter(ctx: { datasourceUrl: string }) {
      const { PrismaPg } = await import('@prisma/adapter-pg')
      const { default: pg } = await import('pg')
      const pool = new pg.Pool({ connectionString: ctx.datasourceUrl })
      return new PrismaPg(pool)
    },
  },
})
