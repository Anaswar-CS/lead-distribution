'use client'
import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

interface LogEntry { time: string; msg: string; type: 'info' | 'success' | 'error' | 'warn' }

export default function TestTools() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState<string | null>(null)
  const [lastEventId, setLastEventId] = useState<string | null>(null)

  function log(msg: string, type: LogEntry['type'] = 'info') {
    setLogs(l => [{ time: new Date().toLocaleTimeString(), msg, type }, ...l])
  }

  async function resetQuota(reuse = false) {
    const eventId = reuse && lastEventId ? lastEventId : uuidv4()
    if (!reuse) setLastEventId(eventId)
    setLoading('reset')
    log(`Calling webhook with eventId: ${eventId.slice(0, 8)}...`, 'info')
    try {
      const res = await fetch('/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, action: 'reset_quota' }),
      })
      const data = await res.json()
      if (data.alreadyProcessed) {
        log(`✓ Idempotent: Event already processed — quota NOT changed again.`, 'warn')
      } else if (data.success) {
        log(`✓ Quota reset successfully for all providers.`, 'success')
      } else {
        log(`✗ Error: ${data.error}`, 'error')
      }
    } catch (e) {
      log(`✗ Network error`, 'error')
    }
    setLoading(null)
  }

  async function generateLeads() {
    setLoading('gen')
    log('Generating 10 leads concurrently...', 'info')
    const services = [1, 2, 3]
    const promises = Array.from({ length: 10 }, (_, i) => {
      const svcId = services[i % 3]
      return fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Test User ${i + 1}`,
          phone: `TEST${String(i).padStart(7, '0')}`,
          city: 'TestCity',
          serviceId: svcId,
          description: `Concurrency test lead #${i + 1}`,
        }),
      }).then(r => r.json())
    })

    const results = await Promise.allSettled(promises)
    let ok = 0, fail = 0
    results.forEach((r, i) => {
      if (r.status === 'fulfilled' && r.value.success) {
        ok++
        log(`  Lead ${i + 1}: ✓ assigned to providers [${r.value.assignedProviders?.join(', ')}]`, 'success')
      } else {
        fail++
        const msg = r.status === 'fulfilled' ? r.value.error : 'network error'
        log(`  Lead ${i + 1}: ✗ ${msg}`, 'error')
      }
    })
    log(`Done — ${ok} succeeded, ${fail} failed.`, ok > 0 ? 'info' : 'error')
    setLoading(null)
  }

  const colors: Record<string, string> = {
    info: '#94a3b8', success: '#86efac', error: '#fca5a5', warn: '#fde68a',
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>Test Tools</h1>
      <p style={{ color: '#94a3b8', marginBottom: '2rem', fontSize: '0.875rem' }}>
        Simulate payment webhooks, test idempotency, and generate concurrent leads.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>🔄 Reset Provider Quota</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem' }}>
            Simulates a successful subscription payment. Resets all providers' quota back to 10.
            Uses a new unique eventId each time.
          </p>
          <button className="btn btn-success" onClick={() => resetQuota(false)} disabled={loading !== null} style={{ width: '100%', justifyContent: 'center' }}>
            {loading === 'reset' ? 'Processing...' : '⚡ Reset Quota (new event)'}
          </button>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>🔁 Test Idempotency</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem' }}>
            Sends the SAME webhook eventId again. Should be a no-op — quota must NOT reset again.
            Run "Reset Quota" first to get an eventId.
          </p>
          <button className="btn btn-warn" onClick={() => resetQuota(true)} disabled={loading !== null || !lastEventId} style={{ width: '100%', justifyContent: 'center' }}>
            ↩ Replay Last Event
          </button>
          {lastEventId && <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.5rem' }}>Last ID: {lastEventId.slice(0, 16)}…</div>}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>⚡ Concurrency Test</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem' }}>
            Fires 10 lead creation requests simultaneously to verify serializable transactions
            prevent double-assignment.
          </p>
          <button className="btn btn-danger" onClick={generateLeads} disabled={loading !== null} style={{ width: '100%', justifyContent: 'center' }}>
            {loading === 'gen' ? 'Running...' : '🚀 Generate 10 Leads Now'}
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem' }}>📋 Activity Log</h3>
          <button className="btn" style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem', background: '#334155', color: '#94a3b8' }} onClick={() => setLogs([])}>Clear</button>
        </div>
        {logs.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.85rem' }}>No activity yet. Run a test above.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontFamily: 'monospace', fontSize: '0.8rem', maxHeight: 400, overflowY: 'auto' }}>
            {logs.map((l, i) => (
              <div key={i} style={{ color: colors[l.type] }}>
                <span style={{ color: '#475569' }}>[{l.time}]</span> {l.msg}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#64748b' }}>
        <strong style={{ color: '#94a3b8' }}>Note:</strong> Webhook quota reset is ONLY accessible from this test panel. 
        The normal customer form does not trigger quota resets. Idempotency is enforced via a unique <code style={{ background: '#0f172a', padding: '0 0.3rem', borderRadius: 4 }}>eventId</code> stored in the <code style={{ background: '#0f172a', padding: '0 0.3rem', borderRadius: 4 }}>WebhookEvent</code> table.
      </div>
    </div>
  )
}
