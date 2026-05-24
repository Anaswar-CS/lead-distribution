import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { allocateLead } from '@/lib/allocate'
import { notifyClients } from '../sse/route'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, phone, city, serviceId, description } = body

    if (!name || !phone || !city || !serviceId || !description) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 })
    }

    const existing = await prisma.lead.findUnique({
      where: { phone_serviceId: { phone, serviceId: Number(serviceId) } },
    })
    if (existing) {
      return NextResponse.json({ error: 'This phone number already has a lead for this service.' }, { status: 409 })
    }

    const lead = await prisma.lead.create({
      data: { name, phone, city, serviceId: Number(serviceId), description },
    })

    const assignedProviders = await allocateLead(lead.id, Number(serviceId))

    // Notify all SSE clients
    notifyClients({ type: 'NEW_LEAD', leadId: lead.id, serviceId: Number(serviceId), assignedProviders })

    return NextResponse.json({ success: true, leadId: lead.id, assignedProviders })
  } catch (err: unknown) {
    console.error(err)
    if (err instanceof Error && err.message?.includes('Unique constraint')) {
      return NextResponse.json({ error: 'Duplicate lead detected.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function GET() {
  const leads = await prisma.lead.findMany({
    include: { service: true, assignments: { include: { provider: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(leads)
}
