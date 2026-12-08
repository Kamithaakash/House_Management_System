import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import InstallPrompt from '../components/InstallPrompt'
import { useAuth } from '../context/AuthContext'
import usePageMeta from '../hooks/usePageMeta'

// Computed once per page visit (keeps render pure)
function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0][0] || '?').toUpperCase()
}

// Animated background: 3 soft radial-gradient blobs drifting slowly (transform only).
// Warm rose tint harmonizes with the crimson "V" in landing-logo.png.
const AnimatedBackground = memo(function AnimatedBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 mx-auto max-w-md overflow-hidden bg-slate-50"
      aria-hidden="true"
    >
      <div
        className="vimana-blob vimana-blob-a -left-1/4 -top-[10%] h-[55vh] w-[110%]"
        style={{ background: 'radial-gradient(closest-side, rgba(99, 102, 241, 0.22), transparent)' }}
      />
      <div
        className="vimana-blob vimana-blob-b -right-1/3 top-[30%] h-[55vh] w-[110%]"
        style={{ background: 'radial-gradient(closest-side, rgba(56, 189, 248, 0.18), transparent)' }}
      />
      <div
        className="vimana-blob vimana-blob-c -left-1/4 bottom-[-15%] h-[50vh] w-[100%]"
        style={{ background: 'radial-gradient(closest-side, rgba(244, 63, 94, 0.10), transparent)' }}
      />
      {/* Fade into the bottom tab bar */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248, 250, 252, 0.85) 0%, transparent 14%, transparent 84%, rgba(248, 250, 252, 0.95) 100%)',
        }}
      />
    </div>
  )
})

export default function Dashboard() {
  usePageMeta('Home | Vimana', '', true) // private: noindex

  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [greeting] = useState(getGreeting)

  const firstName = (user.name || '').split(' ')[0]
  const isAdmin = user.role === 'admin'

  return (
    <>
      <AnimatedBackground />

      <div className="relative z-[1] space-y-6">
        {/* Greeting */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Welcome back
            </p>
            <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-slate-900">
              {greeting}, {firstName}
            </h1>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="grid size-11 place-items-center rounded-full border border-white/80 bg-white/65 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-white/90"
            >
              {getInitials(user.name)}
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-12 z-10 w-44 overflow-hidden rounded-2xl border border-white/80 bg-white/95 py-1 shadow-lg">
                {isAdmin && (
                  <Link to="/admin" className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                    Admin panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="block w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-slate-50"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Centered Vimana landing logo with soft masked crimson/slate aura */}
        <div className="relative flex justify-center py-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 size-52 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(159, 18, 57, 0.16) 0%, rgba(225, 29, 72, 0.08) 38%, rgba(15, 23, 42, 0.04) 58%, transparent 74%)',
            }}
          />
          <img
            src="/landing-logo.png"
            alt="Vimana"
            width="116"
            height="116"
            className="relative z-[1] h-28 w-28 object-contain drop-shadow-sm"
          />
        </div>

        {/* Bottom area: House Rules & Terms card + optional install prompt */}
        <div className="space-y-3">
          <Link
            to="/rules"
            className="flex items-center justify-between gap-4 rounded-3xl border border-white/80 bg-gradient-to-br from-white/80 via-white/55 to-indigo-50/45 p-5 shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/90 bg-white/75 text-indigo-700 shadow-xs">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="size-5"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  House guidelines
                </span>
                <h2 className="mt-0.5 text-base font-semibold text-slate-900">House Rules &amp; Terms</h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {isAdmin
                    ? 'View, add, edit, or delete boarding rules'
                    : 'Read boarding house rules and terms & conditions'}
                </p>
              </div>
            </div>

            <span
              className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-600/10 text-sm font-semibold text-indigo-700"
              aria-hidden="true"
            >
              →
            </span>
          </Link>

          <InstallPrompt />
        </div>
      </div>
    </>
  )
}
