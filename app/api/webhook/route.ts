import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { notifyClients } from '../sse/route'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { eventId, action } = body

    if (!eventId) {
      return NextResponse.json({ error: 'eventId is required for idempotency.' }, { status: 400 })
    }
    if (action !== 'reset_quota') {
      return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
    }

    const existing = await prisma.webhookEvent.findUnique({ where: { eventId } })
    if (existing) {
      return NextResponse.json({ success: true, message: 'Already processed (idempotent).', alreadyProcessed: true })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma.$transaction as any)(async (tx: any) => {
      await tx.webhookEvent.create({ data: { eventId } })
      await tx.provider.updateMany({ data: { monthlyQuota: 10, leadsReceived: 0 } })
    })

    notifyClients({ type: 'QUOTA_RESET' })
    return NextResponse.json({ success: true, message: 'Quota reset successfully.' })
  } catch (err: unknown) {
    console.error(err)
    if (err instanceof Error && err.message?.includes('Unique constraint')) {
      return NextResponse.json({ success: true, message: 'Already processed (idempotent).', alreadyProcessed: true })
    }
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
