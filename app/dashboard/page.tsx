'use client'
import { useState, useEffect, useCallback } from 'react'

interface Lead {
  id: number
  name: string
  phone: string
  city: string
  description: string
  createdAt: string
  service: { name: string }
}

interface Assignment {
  id: number
  assignedAt: string
  lead: Lead
}

interface Provider {
  id: number
  name: string
  monthlyQuota: number
  leadsReceived: number
  leadAssignments: Assignment[]
}

export default function Dashboard() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [loading, setLoading] = useState(true)
  const [sseStatus, setSseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting')
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)
  const [selected, setSelected] = useState<number | null>(null)

  const fetchProviders = useCallback(async () => {
    try {
      const res = await fetch('/api/providers')
      const data = await res.json()
      setProviders(data)
      setLastUpdate(new Date().toLocaleTimeString())
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    fetchProviders()

    // SSE real-time
    const es = new EventSource('/api/sse')
    es.onopen = () => setSseStatus('connected')
    es.onerror = () => setSseStatus('error')
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'NEW_LEAD' || data.type === 'QUOTA_RESET') {
          fetchProviders()
        }
      } catch { /* heartbeat */ }
    }
    return () => es.close()
  }, [fetchProviders])

  const selectedProvider = selected !== null ? providers.find(p => p.id === selected) : null

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Provider Dashboard</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Live allocation state — updates automatically
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {lastUpdate && <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Updated: {lastUpdate}</span>}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: sseStatus === 'connected' ? '#22c55e' : sseStatus === 'error' ? '#ef4444' : '#f59e0b', display: 'inline-block' }} />
            <span style={{ color: '#94a3b8' }}>SSE {sseStatus}</span>
          </div>
          <button className="btn" style={{ background: '#334155', color: '#f1f5f9', padding: '0.4rem 0.9rem' }} onClick={fetchProviders}>↻ Refresh</button>
        </div>
      </div>

      {loading ? (
        <div style={{ color: '#94a3b8', textAlign: 'center', padding: '3rem' }}>Loading providers...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
          {providers.map(p => {
            const quotaUsed = 10 - p.monthlyQuota
            const pct = Math.max(0, Math.min(100, (p.monthlyQuota / 10) * 100))
            const isSelected = selected === p.id
            return (
              <div key={p.id} className="card" style={{ cursor: 'pointer', border: isSelected ? '1px solid #6366f1' : '1px solid #334155', transition: 'all 0.15s' }}
                onClick={() => setSelected(isSelected ? null : p.id)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>{p.name}</span>
                  <span className={`badge ${p.monthlyQuota > 5 ? 'badge-green' : p.monthlyQuota > 0 ? 'badge-orange' : 'badge-red'}`}>
                    {p.monthlyQuota > 0 ? `${p.monthlyQuota} left` : 'Full'}
                  </span>
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                    <span>Monthly Quota</span><span>{p.monthlyQuota}/10 remaining</span>
                  </div>
                  <div style={{ height: 6, background: '#334155', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: pct > 50 ? '#22c55e' : pct > 20 ? '#f59e0b' : '#ef4444', borderRadius: 99, transition: 'width 0.3s' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                  <div><span style={{ color: '#94a3b8' }}>Received: </span><strong>{p.leadsReceived}</strong></div>
                  <div><span style={{ color: '#94a3b8' }}>Assigned: </span><strong>{p.leadAssignments.length}</strong></div>
                </div>

                {isSelected && (
                  <div style={{ marginTop: '1rem', borderTop: '1px solid #334155', paddingTop: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 600 }}>ASSIGNED LEADS</div>
                    {p.leadAssignments.length === 0 ? (
                      <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>No leads yet</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 220, overflowY: 'auto' }}>
                        {p.leadAssignments.map(a => (
                          <div key={a.id} style={{ background: '#0f172a', borderRadius: 6, padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}>
                            <div style={{ fontWeight: 600 }}>#{a.lead.id} — {a.lead.name}</div>
                            <div style={{ color: '#94a3b8' }}>{a.lead.service.name} · {a.lead.city}</div>
                            <div style={{ color: '#64748b', fontSize: '0.75rem' }}>{new Date(a.assignedAt).toLocaleString()}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {selectedProvider && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>{selectedProvider.name} — Full Lead List</h2>
          {selectedProvider.leadAssignments.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No leads assigned.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Lead #</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Name</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Phone</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>City</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Service</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Assigned At</th>
                </tr>
              </thead>
              <tbody>
                {selectedProvider.leadAssignments.map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #1e293b' }}>
                    <td style={{ padding: '0.6rem 0.75rem', color: '#94a3b8' }}>#{a.lead.id}</td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>{a.lead.name}</td>
                    <td style={{ padding: '0.6rem 0.75rem', color: '#94a3b8' }}>{a.lead.phone}</td>
                    <td style={{ padding: '0.6rem 0.75rem', color: '#94a3b8' }}>{a.lead.city}</td>
                    <td style={{ padding: '0.6rem 0.75rem' }}><span className="badge badge-purple">{a.lead.service.name}</span></td>
                    <td style={{ padding: '0.6rem 0.75rem', color: '#64748b', fontSize: '0.8rem' }}>{new Date(a.assignedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
