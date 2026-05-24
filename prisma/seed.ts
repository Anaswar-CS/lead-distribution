import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')

const adapter = new PrismaPg({ connectionString: url })
const prisma = new PrismaClient({ adapter } as any)

async function main() {
  console.log('Seeding database...')

  const s1 = await prisma.service.upsert({ where: { name: 'Service 1' }, update: {}, create: { name: 'Service 1' } })
  const s2 = await prisma.service.upsert({ where: { name: 'Service 2' }, update: {}, create: { name: 'Service 2' } })
  const s3 = await prisma.service.upsert({ where: { name: 'Service 3' }, update: {}, create: { name: 'Service 3' } })

  const providers = []
  for (let i = 1; i <= 8; i++) {
    const p = await prisma.provider.upsert({
      where: { name: `Provider ${i}` },
      update: {},
      create: { name: `Provider ${i}`, monthlyQuota: 10, leadsReceived: 0 },
    })
    providers.push(p)
  }

  // Mandatory Rules
  await prisma.mandatoryRule.upsert({ where: { serviceId_providerId: { serviceId: s1.id, providerId: providers[0].id } }, update: {}, create: { serviceId: s1.id, providerId: providers[0].id } })
  await prisma.mandatoryRule.upsert({ where: { serviceId_providerId: { serviceId: s2.id, providerId: providers[4].id } }, update: {}, create: { serviceId: s2.id, providerId: providers[4].id } })
  await prisma.mandatoryRule.upsert({ where: { serviceId_providerId: { serviceId: s3.id, providerId: providers[0].id } }, update: {}, create: { serviceId: s3.id, providerId: providers[0].id } })
  await prisma.mandatoryRule.upsert({ where: { serviceId_providerId: { serviceId: s3.id, providerId: providers[3].id } }, update: {}, create: { serviceId: s3.id, providerId: providers[3].id } })

  // Allocation State (round-robin pools)
  const s1Pool = [providers[1], providers[2], providers[3]]
  for (let i = 0; i < s1Pool.length; i++) {
    await prisma.allocationState.upsert({ where: { serviceId_providerId: { serviceId: s1.id, providerId: s1Pool[i].id } }, update: {}, create: { serviceId: s1.id, providerId: s1Pool[i].id, turnIndex: i } })
  }
  const s2Pool = [providers[5], providers[6], providers[7]]
  for (let i = 0; i < s2Pool.length; i++) {
    await prisma.allocationState.upsert({ where: { serviceId_providerId: { serviceId: s2.id, providerId: s2Pool[i].id } }, update: {}, create: { serviceId: s2.id, providerId: s2Pool[i].id, turnIndex: i } })
  }
  const s3Pool = [providers[1], providers[2], providers[4], providers[5], providers[6], providers[7]]
  for (let i = 0; i < s3Pool.length; i++) {
    await prisma.allocationState.upsert({ where: { serviceId_providerId: { serviceId: s3.id, providerId: s3Pool[i].id } }, update: {}, create: { serviceId: s3.id, providerId: s3Pool[i].id, turnIndex: i } })
  }

  console.log('Seed complete!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
