import Link from 'next/link'

export default function Home() {
  return (
    <div style={{ maxWidth: 700, margin: '4rem auto', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚡</div>
      <h1 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '0.75rem', letterSpacing: '-1px' }}>
        Prowider Lead Distribution System
      </h1>
      <p style={{ color: '#94a3b8', marginBottom: '2.5rem', lineHeight: 1.6 }}>
        A full-stack lead distribution platform. Customers submit service enquiries, and the system automatically
        assigns them to providers using fair round-robin allocation with mandatory rules and real-time updates.
      </p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link href="/request-service" className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.75rem 1.75rem' }}>
          Submit a Lead →
        </Link>
        <Link href="/dashboard" className="btn" style={{ fontSize: '1rem', padding: '0.75rem 1.75rem', background: '#334155', color: '#f1f5f9' }}>
          View Dashboard
        </Link>
        <Link href="/test-tools" className="btn" style={{ fontSize: '1rem', padding: '0.75rem 1.75rem', background: '#334155', color: '#f1f5f9' }}>
          Test Tools
        </Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '3rem' }}>
        {[
          { icon: '🎯', title: 'Smart Allocation', desc: 'Round-robin fair distribution with mandatory provider rules' },
          { icon: '⚡', title: 'Real-time Updates', desc: 'Dashboard updates instantly via Server-Sent Events' },
          { icon: '🔒', title: 'Concurrency Safe', desc: 'Serializable transactions prevent double-assignment' },
        ].map(f => (
          <div key={f.title} className="card" style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{f.icon}</div>
            <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{f.title}</div>
            <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
