import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import InstallPrompt from '../components/InstallPrompt'
import { ErrorText } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import useAction from '../hooks/useAction'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'
import { api } from '../services/api'
import { formatCents } from '../utils/money'

// Shared glass card style (Flyweight). No backdrop-filter on purpose: blurring an
// animated background every frame is what causes lag on phones.
const glass = 'rounded-3xl border border-white/70 bg-white/50 shadow-lg shadow-indigo-950/5'

function Icon({ children, className = 'size-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

const QUICK_ACTIONS = [
  {
    to: '/add-expense',
    label: 'Add',
    icon: (
      <Icon>
        <path d="M12 5v14M5 12h14" />
      </Icon>
    ),
  },
  {
    to: '/my-bill',
    label: 'Settle up',
    icon: (
      <Icon>
        <rect width="20" height="12" x="2" y="6" rx="2" />
        <circle cx="12" cy="12" r="2" />
      </Icon>
    ),
  },
  {
    to: '/chores',
    label: 'Chores',
    icon: (
      <Icon>
        <path d="m3 21 9-9" />
        <path d="M12.5 4.5 19.5 11.5" />
        <path d="M15 2 22 9l-6 6-7-7z" />
      </Icon>
    ),
  },
  {
    to: '/history',
    label: 'History',
    icon: (
      <Icon>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </Icon>
    ),
  },
]

const SECTION_LABEL = {
  food: 'Food',
  boarding_fee: 'Boarding fee',
  electric_bill: 'Electricity',
  water_bill: 'Water',
  material: 'Item',
}

// Computed once per page visit (keeps render pure)
function getHeaderText() {
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const date = now.toLocaleDateString('en-LK', { weekday: 'long', day: 'numeric', month: 'long' })
  return { greeting, date }
}

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0][0] || '?').toUpperCase()
}

function daysUntil(isoDate) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(`${isoDate}T00:00:00`)
  return Math.round((due - today) / 86400000)
}

// Animated background: 3 soft radial-gradient blobs drifting slowly (transform only).
const AnimatedBackground = memo(function AnimatedBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 mx-auto max-w-md overflow-hidden bg-slate-50"
      aria-hidden="true"
    >
      <div
        className="vimana-blob vimana-blob-a -left-1/4 -top-[10%] h-[55vh] w-[110%]"
        style={{ background: 'radial-gradient(closest-side, rgba(99, 102, 241, 0.26), transparent)' }}
      />
      <div
        className="vimana-blob vimana-blob-b -right-1/3 top-[30%] h-[55vh] w-[110%]"
        style={{ background: 'radial-gradient(closest-side, rgba(56, 189, 248, 0.22), transparent)' }}
      />
      <div
        className="vimana-blob vimana-blob-c -left-1/4 bottom-[-15%] h-[50vh] w-[100%]"
        style={{ background: 'radial-gradient(closest-side, rgba(16, 185, 129, 0.14), transparent)' }}
      />
      {/* Fade into the top header and bottom tab bar */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248, 250, 252, 0.9) 0%, transparent 14%, transparent 84%, rgba(248, 250, 252, 0.95) 100%)',
        }}
      />
    </div>
  )
})

const BalanceHero = memo(function BalanceHero({ youOweCents, owedToYouCents }) {
  const netCents = owedToYouCents - youOweCents
  const settled = youOweCents === 0 && owedToYouCents === 0

  return (
    <Link to="/my-bill" className={`${glass} block p-5 transition active:scale-[0.99]`}>
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Your balance</span>
        <span className="text-indigo-700">View bill →</span>
      </div>

      {settled ? (
        <p className="mt-2 text-[28px] font-semibold tracking-tight text-emerald-700">All settled up</p>
      ) : (
        <p
          className={`mt-2 font-mono text-[32px] font-semibold leading-tight tracking-tight tabular-nums ${
            netCents >= 0 ? 'text-emerald-700' : 'text-red-600'
          }`}
        >
          {netCents >= 0 ? '+' : '−'} {formatCents(Math.abs(netCents))}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-white/70 bg-white/40 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-red-700">You owe</p>
          <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-slate-900">
            {formatCents(youOweCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-white/70 bg-white/40 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-emerald-700">Owed to you</p>
          <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-slate-900">
            {formatCents(owedToYouCents)}
          </p>
        </div>
      </div>
    </Link>
  )
})

function AttentionRow({ to, tone = 'amber', text, action }) {
  const tones = {
    amber: 'border-amber-300/60 text-amber-900',
    indigo: 'border-indigo-300/60 text-indigo-900',
    red: 'border-red-300/60 text-red-900',
  }
  const dots = { amber: 'bg-amber-500', indigo: 'bg-indigo-500', red: 'bg-red-500' }

  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-2xl border bg-white/50 px-4 py-3 text-sm transition active:scale-[0.99] ${tones[tone]}`}
    >
      <span className={`size-2 shrink-0 rounded-full ${dots[tone]}`} />
      <span className="min-w-0 flex-1">{text}</span>
      <span className="shrink-0 text-xs font-semibold">{action} →</span>
    </Link>
  )
}

const CleaningCard = memo(function CleaningCard({ turn, canMarkDone, busy, onMarkDone }) {
  const days = daysUntil(turn.due_date)
  const status =
    turn.status === 'overdue'
      ? ['Overdue', 'bg-red-500/10 text-red-700']
      : turn.status === 'pending_approval'
        ? ['Waiting approval', 'bg-amber-500/10 text-amber-800']
        : ['Active', 'bg-emerald-500/10 text-emerald-700']

  return (
    <section className={`${glass} p-4`} aria-labelledby="cleaning-heading">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">Cleaning this week</p>
          <h2 id="cleaning-heading" className="mt-0.5 truncate text-lg font-semibold text-slate-900">
            {turn.group_name}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {turn.status === 'active' && days >= 0
              ? days === 0
                ? 'Due today'
                : `Due in ${days} day${days === 1 ? '' : 's'}`
              : `Due ${turn.due_date}`}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status[1]}`}>{status[0]}</span>
      </div>

      {canMarkDone ? (
        <button
          type="button"
          disabled={busy}
          onClick={onMarkDone}
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl border border-indigo-400/50 bg-indigo-600/80 text-sm font-semibold text-white transition hover:bg-indigo-700/90 active:scale-[0.99] disabled:opacity-50"
        >
          {busy ? 'Please wait...' : 'Mark as done'}
        </button>
      ) : (
        <Link to="/chores" className="mt-3 block text-xs font-semibold text-indigo-700">
          Open chores →
        </Link>
      )}
    </section>
  )
})

const RecentActivity = memo(function RecentActivity({ rows }) {
  if (rows.length === 0) return null

  return (
    <section className={`${glass} p-4`} aria-labelledby="recent-heading">
      <div className="flex items-baseline justify-between">
        <h2 id="recent-heading" className="text-[15px] font-semibold text-slate-900">
          Recent activity
        </h2>
        <Link to="/history" className="text-xs font-semibold text-indigo-700">
          See all →
        </Link>
      </div>

      <ul className="mt-2 divide-y divide-slate-900/5">
        {rows.map((row) => (
          <li key={row.expense_id} className="flex items-center gap-3 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/70 bg-white/50 text-[11px] font-semibold text-indigo-700">
              {(SECTION_LABEL[row.section] || 'Item').slice(0, 2)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{row.item_name}</p>
              <p className="truncate text-xs text-slate-500">
                {row.you_paid ? 'You paid' : `Paid by ${row.paid_by_name}`} · {row.expense_date}
              </p>
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatCents(row.your_share_cents)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
})

export default function Dashboard() {
  usePageMeta('Home | Vimana', '', true) // private: noindex

  const { user, logout } = useAuth()
  const breakdown = useLoad('/bill/breakdown')
  const bill = useLoad('/expenses/my-bill')
  const chores = useLoad('/chores')
  const penalties = useLoad('/penalties/me')
  const { busy, error: actionError, run } = useAction()
  const [menuOpen, setMenuOpen] = useState(false)
  const [headerText] = useState(getHeaderText)

  const data = breakdown.data
  const firstName = (user.name || '').split(' ')[0]

  // --- Attention items (only shown when something actually needs the user) ---
  const toConfirm = data ? data.pending_settlements.filter((s) => s.to_user === user.id) : []
  const hasRedirectOption = data
    ? data.person_cards.some((c) => c.direction === 'owes_you') &&
      data.person_cards.some((c) => c.direction === 'you_owe')
    : false

  const turn = chores.data?.current_turn ?? null
  const myGroup = turn ? chores.data.groups.find((g) => g.id === turn.group_id) : null
  const isMyGroupTurn = !!myGroup && myGroup.member_ids.includes(user.id)
  const canMarkDone =
    !!turn && (turn.status === 'active' || turn.status === 'overdue') && (isMyGroupTurn || user.role === 'admin')

  const pendingFine = penalties.data?.obligations.find((o) => o.status === 'pending')
  const points = penalties.data?.active_points ?? 0
  const threshold = penalties.data?.threshold ?? 0

  const recentRows = bill.data ? bill.data.rows.slice(0, 4) : []

  function markDone() {
    run(async () => {
      await api(`/chores/${turn.id}/mark-done`, { method: 'POST' })
      chores.reload()
    })
  }

  return (
    <>
      <AnimatedBackground />

      <div className="relative z-[1] space-y-4">
        {/* Greeting */}
        <header className="flex items-start justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{headerText.date}</p>
            <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-slate-900">
              {headerText.greeting}, {firstName}
            </h1>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="grid size-11 place-items-center rounded-full border border-white/80 bg-white/60 text-sm font-semibold text-indigo-700 shadow-sm"
            >
              {getInitials(user.name)}
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-12 z-10 w-44 overflow-hidden rounded-2xl border border-white/80 bg-white/95 py-1 shadow-lg">
                {user.role === 'admin' && (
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

        <ErrorText text={breakdown.error || actionError} />

        {/* Balance */}
        {data ? (
          <BalanceHero youOweCents={data.total_you_owe_cents} owedToYouCents={data.total_owed_to_you_cents} />
        ) : (
          !breakdown.error && <div className={`${glass} h-[168px] animate-pulse`} />
        )}

        {/* Needs your attention */}
        {(toConfirm.length > 0 || hasRedirectOption || pendingFine || (canMarkDone && turn.status === 'overdue')) && (
          <section className="space-y-2" aria-label="Needs your attention">
            {toConfirm.map((s) => (
              <AttentionRow
                key={s.id}
                to="/my-bill"
                text={`${s.from_name} paid you ${formatCents(s.amount_cents)}`}
                action="Confirm"
              />
            ))}
            {canMarkDone && turn.status === 'overdue' && (
              <AttentionRow to="/chores" tone="red" text="Your cleaning turn is overdue" action="Open" />
            )}
            {pendingFine && (
              <AttentionRow
                to="/chores"
                tone="red"
                text={`Penalty: pay ${pendingFine.amount_cents != null ? formatCents(pendingFine.amount_cents) : 'fine'} or bring materials`}
                action="View"
              />
            )}
            {hasRedirectOption && (
              <AttentionRow to="/my-bill" tone="indigo" text="You can redirect a payment" action="Open" />
            )}
          </section>
        )}

        {/* Quick actions */}
        <nav aria-label="Quick actions" className="grid grid-cols-4 gap-2">
          {QUICK_ACTIONS.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-2xl py-2 text-xs font-medium text-slate-700 transition active:scale-95"
            >
              <span className="grid size-12 place-items-center rounded-2xl border border-white/80 bg-white/60 text-indigo-700 shadow-sm">
                {a.icon}
              </span>
              {a.label}
            </Link>
          ))}
        </nav>

        {/* Cleaning turn */}
        {turn && <CleaningCard turn={turn} canMarkDone={canMarkDone} busy={busy} onMarkDone={markDone} />}

        {/* Penalty points (only if any) */}
        {points > 0 && threshold > 0 && (
          <Link to="/chores" className={`${glass} block p-4`}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium text-slate-700">Penalty points</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {points} / {threshold}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-900/10">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${Math.min(100, Math.round((points / threshold) * 100))}%` }}
              />
            </div>
          </Link>
        )}

        {/* Recent activity */}
        <RecentActivity rows={recentRows} />

        <InstallPrompt />
      </div>
    </>
  )
}
