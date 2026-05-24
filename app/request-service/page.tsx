'use client'
import { useState, useEffect } from 'react'

interface Service { id: number; name: string }

export default function RequestService() {
  const [services, setServices] = useState<Service[]>([])
  const [form, setForm] = useState({ name: '', phone: '', city: '', serviceId: '', description: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  const [result, setResult] = useState<{ leadId: number; assignedProviders: number[] } | null>(null)

  useEffect(() => {
    fetch('/api/services').then(r => r.json()).then(setServices)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setMsg('')
    setResult(null)
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, serviceId: Number(form.serviceId) }),
      })
      const data = await res.json()
      if (!res.ok) {
        setStatus('error')
        setMsg(data.error || 'Something went wrong.')
      } else {
        setStatus('success')
        setMsg('Your lead was submitted and assigned successfully!')
        setResult(data)
        setForm({ name: '', phone: '', city: '', serviceId: '', description: '' })
      }
    } catch {
      setStatus('error')
      setMsg('Network error. Please try again.')
    }
  }

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>Request a Service</h1>
      <p style={{ color: '#94a3b8', marginBottom: '2rem', fontSize: '0.9rem' }}>
        Fill in your details and select a service. We'll automatically match you with the best providers.
      </p>

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label>Full Name *</label>
            <input placeholder="John Doe" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label>Phone Number *</label>
            <input placeholder="9999999999" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
          </div>
          <div>
            <label>City *</label>
            <input placeholder="Mumbai" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} required />
          </div>
          <div>
            <label>Service Type *</label>
            <select value={form.serviceId} onChange={e => setForm(f => ({ ...f, serviceId: e.target.value }))} required>
              <option value="">Select a service...</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label>Description *</label>
            <textarea rows={3} placeholder="Briefly describe your requirement..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required style={{ resize: 'vertical' }} />
          </div>

          {msg && (
            <div style={{
              padding: '0.75rem 1rem',
              borderRadius: 8,
              background: status === 'error' ? '#450a0a' : '#14532d',
              color: status === 'error' ? '#fca5a5' : '#86efac',
              fontSize: '0.875rem',
            }}>{msg}</div>
          )}

          {result && (
            <div style={{ background: '#1e3a5f', borderRadius: 8, padding: '0.75rem 1rem', fontSize: '0.85rem' }}>
              <strong>Lead #{result.leadId}</strong> assigned to Providers:{' '}
              {result.assignedProviders.map(id => <span key={id} className="badge badge-blue" style={{ margin: '0 2px' }}>P{id}</span>)}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={status === 'loading'} style={{ marginTop: '0.5rem', justifyContent: 'center' }}>
            {status === 'loading' ? 'Submitting...' : 'Submit Lead'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#94a3b8' }}>
        <strong style={{ color: '#f1f5f9' }}>Duplicate Protection:</strong> The same phone number cannot submit two leads for the same service. Different services are allowed.
      </div>
    </div>
  )
}
