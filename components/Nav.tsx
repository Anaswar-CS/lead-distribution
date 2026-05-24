'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: 'Home' },
  { href: '/request-service', label: 'Request Service' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/test-tools', label: 'Test Tools' },
]

export default function Nav() {
  const path = usePathname()
  return (
    <nav style={{
      background: '#1e293b',
      borderBottom: '1px solid #334155',
      padding: '0 1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '2rem',
      height: 56,
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#6366f1', letterSpacing: '-0.5px' }}>
        ⚡ Prowider
      </span>
      <div style={{ display: 'flex', gap: '0.25rem' }}>
        {links.map(l => (
          <Link key={l.href} href={l.href} style={{
            padding: '0.4rem 0.9rem',
            borderRadius: 6,
            fontSize: '0.875rem',
            fontWeight: path === l.href ? 700 : 400,
            background: path === l.href ? '#334155' : 'transparent',
            color: path === l.href ? '#f1f5f9' : '#94a3b8',
            textDecoration: 'none',
            transition: 'all 0.15s',
          }}>{l.label}</Link>
        ))}
      </div>
    </nav>
  )
}
