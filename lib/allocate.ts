import { prisma } from './prisma'

export async function allocateLead(leadId: number, serviceId: number): Promise<number[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return await (prisma.$transaction as any)(async (tx: any) => {
    const mandatoryRules = await tx.mandatoryRule.findMany({
      where: { serviceId },
      include: { provider: true },
    })

    const assigned: number[] = []

    for (const rule of mandatoryRules) {
      if (rule.provider.monthlyQuota > 0) {
        assigned.push(rule.providerId)
      }
    }

    const remainingSlots = 3 - assigned.length

    if (remainingSlots > 0) {
      const poolStates = await tx.allocationState.findMany({
        where: { serviceId },
        orderBy: { turnIndex: 'asc' },
        include: { provider: true },
      })

      let picked = 0
      for (const state of poolStates) {
        if (picked >= remainingSlots) break
        if (assigned.includes(state.providerId)) continue
        if (state.provider.monthlyQuota <= 0) continue
        assigned.push(state.providerId)
        picked++
      }

      // Rotate: move picked fair-pool providers to end of queue
      const maxIndex = poolStates.length
      let offset = 0
      const mandatoryIds = new Set(mandatoryRules.map((r: { providerId: number }) => r.providerId))
      for (const state of poolStates) {
        if (assigned.includes(state.providerId) && !mandatoryIds.has(state.providerId)) {
          await tx.allocationState.update({
            where: { id: state.id },
            data: { turnIndex: maxIndex + offset },
          })
          offset++
        }
      }
    }

    for (const providerId of assigned) {
      await tx.leadAssignment.create({ data: { leadId, providerId } })
      await tx.provider.update({
        where: { id: providerId },
        data: {
          monthlyQuota: { decrement: 1 },
          leadsReceived: { increment: 1 },
        },
      })
    }

    return assigned
  }, {
    isolationLevel: 'Serializable',
    maxWait: 5000,
    timeout: 10000,
  })
}
