import { NextResponse } from 'next/server'

// Global SSE clients registry
const clients = new Set<ReadableStreamDefaultController>()

export function notifyClients(data: unknown) {
  const msg = `data: ${JSON.stringify(data)}\n\n`
  clients.forEach((ctrl) => {
    try { ctrl.enqueue(new TextEncoder().encode(msg)) } catch { clients.delete(ctrl) }
  })
}

export async function GET() {
  const stream = new ReadableStream({
    start(controller) {
      clients.add(controller)
      // Send initial heartbeat
      controller.enqueue(new TextEncoder().encode(': connected\n\n'))

      // Heartbeat every 25s to keep connection alive
      const interval = setInterval(() => {
        try { controller.enqueue(new TextEncoder().encode(': ping\n\n')) }
        catch { clearInterval(interval); clients.delete(controller) }
      }, 25000)
    },
    cancel(controller) {
      clients.delete(controller)
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
