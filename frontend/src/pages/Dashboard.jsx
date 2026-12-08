import { useState } from 'react'
import { Link } from 'react-router-dom'
import InstallPrompt from '../components/InstallPrompt'
import { useAuth } from '../context/AuthContext'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'
import { formatCents } from '../utils/money'

// Computed once per page visit (keeps render pure)
function getHeaderState() {
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return { greeting, todayIso: now.toLocaleDateString('en-CA') }
}

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0][0] || '?').toUpperCase()
}

function UrgentPill({ to, tone = 'amber', text, action }) {
  const dots = {
    amber: 'bg-amber-500 ring-amber-500/20',
    red: 'bg-red-500 ring-red-500/20',
  }

  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-3 rounded-3xl border border-white/80 bg-gradient-to-br from-white/85 via-white/60 to-indigo-50/45 px-4 py-3.5 text-sm shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={`size-2.5 shrink-0 rounded-full ring-4 ${dots[tone]}`} />
        <span className="min-w-0 truncate font-semibold text-slate-900">{text}</span>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-indigo-200/60 bg-indigo-50/80 px-3 py-1 text-xs font-semibold text-indigo-700 transition group-hover:translate-x-0.5">
        {action}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="size-3.5"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </span>
    </Link>
  )
}

function HomeNavCard({ to, badge, title, description, icon, count = 0 }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-4 rounded-3xl border border-white/80 bg-gradient-to-br from-white/80 via-white/55 to-indigo-50/45 p-5 shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl border border-white/90 bg-white/75 text-indigo-700 shadow-xs">
          {icon}
          {count > 0 && (
            <span
              aria-label={`${count} unread`}
              className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white ring-2 ring-white"
            >
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700">
            {badge}
          </span>
          <h2 className="mt-0.5 text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 truncate text-xs text-slate-600">{description}</p>
        </div>
      </div>

      <span
        className="grid size-9 shrink-0 place-items-center rounded-full border border-indigo-200/60 bg-indigo-50/80 text-indigo-700 transition group-hover:translate-x-0.5"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </span>
    </Link>
  )
}

export default function Dashboard() {
  usePageMeta('Home | Vimana', '', true) // private: noindex

  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [headerState] = useState(getHeaderState)
  const [seenAt] = useState(() => localStorage.getItem(`vimana_notices_seen_${user.id}`) || '')

  const notices = useLoad('/notices')
  const breakdown = useLoad('/bill/breakdown')
  const chores = useLoad('/chores')
  const penalties = useLoad('/penalties/me')

  const firstName = (user.name || '').split(' ')[0]
  const isAdmin = user.role === 'admin'

  // Urgent action pills (hidden completely when nothing needs immediate attention)
  const pendingConfirm = (breakdown.data?.pending_settlements || []).filter((s) => s.to_user === user.id)
  const turn = chores.data?.current_turn ?? null
  const myGroup = turn ? chores.data.groups.find((g) => g.id === turn.group_id) : null
  const isMyGroupTurn = !!myGroup && myGroup.member_ids.includes(user.id)
  const urgentChore =
    turn &&
    (isMyGroupTurn || isAdmin) &&
    (turn.status === 'overdue' || (turn.status === 'active' && turn.due_date <= headerState.todayIso))
  const pendingFine = penalties.data?.obligations.find((o) => o.status === 'pending')
  const hasUrgent = pendingConfirm.length > 0 || urgentChore || !!pendingFine

  const latestNotice = notices.data?.[0]
  const unreadNoticeCount = (notices.data || []).filter((n) => !seenAt || n.updated_at > seenAt).length

  return (
    <>
      {/* Responsive blurred & masked geometric background */}
      <div
        className="pointer-events-none fixed inset-0 z-0 mx-auto max-w-md overflow-hidden bg-slate-50"
        aria-hidden="true"
      >
        <img
          src="/test1.webp"
          alt=""
          className="h-full w-full scale-105 object-cover object-center opacity-80 blur-[2px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(248, 250, 252, 0.72) 0%, rgba(248, 250, 252, 0.22) 25%, rgba(248, 250, 252, 0.28) 78%, rgba(248, 250, 252, 0.92) 100%)',
          }}
        />
      </div>

      <div className="relative z-[1] space-y-6">
      {/* Greeting */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Welcome back
          </p>
          <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-slate-900">
            {headerState.greeting}, {firstName}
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

      {/* Centered Vimana landing logo */}
      <div className="flex justify-center py-4">
        <img
          src="/landing-logo.png"
          alt="Vimana"
          width="116"
          height="116"
          className="h-28 w-28 object-contain"
        />
      </div>

      {/* Urgent action pills (only shown when something needs your tap) */}
      {hasUrgent && (
        <section className="space-y-2" aria-label="Action needed">
          {pendingConfirm.map((s) => (
            <UrgentPill
              key={s.id}
              to="/my-bill"
              text={`${s.from_name} paid you ${formatCents(s.amount_cents)}`}
              action="Confirm"
            />
          ))}
          {urgentChore && (
            <UrgentPill
              to="/chores"
              tone={turn.status === 'overdue' ? 'red' : 'amber'}
              text={turn.status === 'overdue' ? 'Cleaning turn is overdue' : 'Cleaning turn is due today'}
              action="Open"
            />
          )}
          {pendingFine && (
            <UrgentPill
              to="/chores"
              tone="red"
              text={`Penalty: pay ${pendingFine.amount_cents != null ? formatCents(pendingFine.amount_cents) : 'fine'} or bring materials`}
              action="View"
            />
          )}
        </section>
      )}

      {/* Home navigation cards */}
      <div className="space-y-3">
        <HomeNavCard
          to="/notices"
          badge="Notice board"
          title="House Notices"
          count={unreadNoticeCount}
          description={
            latestNotice
              ? `Latest: ${latestNotice.title}`
              : isAdmin
                ? 'Post or manage house announcements'
                : 'View boarding house announcements'
          }
          icon={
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
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          }
        />

        <HomeNavCard
          to="/rules"
          badge="House guidelines"
          title="House Rules & Terms"
          description={
            isAdmin
              ? 'View, add, edit, or delete boarding rules'
              : 'Read boarding house rules and terms & conditions'
          }
          icon={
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
          }
        />

        <HomeNavCard
          to="/members"
          badge="Boarding house"
          title="House Members"
          description="See everyone currently staying in the house"
          icon={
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
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          }
        />

        <HomeNavCard
          to="/install"
          badge="Quick guide"
          title="Install App Guide"
          description="How to install Vimana on Android & iPhone"
          icon={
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
              <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
              <path d="M12 18h.01" />
            </svg>
          }
        />

        <InstallPrompt />
      </div>
      </div>
    </>
  )
}
