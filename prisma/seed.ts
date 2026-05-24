import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL! })
const adapter = new PrismaPg(pool)
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0])

async function main() {
  const adminEmail = 'admin@traffpilot.io'
  const existing = await db.user.findUnique({ where: { email: adminEmail } })

  if (!existing) {
    const hash = await bcrypt.hash('admin123', 12)
    await db.user.create({
      data: {
        email: adminEmail,
        passwordHash: hash,
        name: 'Admin',
        role: 'admin',
      },
    })
    console.log('✅ Admin user created: admin@traffpilot.io / admin123')
  } else {
    console.log('ℹ️  Admin user already exists')
  }

  // Demo project
  const project = await db.project.upsert({
    where: { webhookSlug: 'demo-project-1' },
    update: {},
    create: {
      name: 'Demo Channel',
      description: 'Демо-проект для тестирования',
      webhookSlug: 'demo-project-1',
      status: 'active',
      autoApprove: true,
      joinDelay: 0,
    },
  })
  console.log(`✅ Demo project: ${project.name}`)
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
