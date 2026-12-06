import { Suspense } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

function NavIcon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[18px]"
    >
      {children}
    </svg>
  )
}

const TABS = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: (
      <NavIcon>
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </NavIcon>
    ),
  },
  {
    to: '/add-expense',
    label: 'Add',
    icon: (
      <NavIcon>
        <path d="M12 5v14M5 12h14" />
      </NavIcon>
    ),
  },
  {
    to: '/my-bill',
    label: 'Bill',
    icon: (
      <NavIcon>
        <rect width="20" height="12" x="2" y="6" rx="2" />
        <circle cx="12" cy="12" r="2" />
      </NavIcon>
    ),
  },
  {
    to: '/history',
    label: 'History',
    icon: (
      <NavIcon>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </NavIcon>
    ),
  },
  {
    to: '/chores',
    label: 'Chores',
    icon: (
      <NavIcon>
        <path d="m3 21 9-9" />
        <path d="M12.5 4.5 19.5 11.5" />
        <path d="M15 2 22 9l-6 6-7-7z" />
      </NavIcon>
    ),
  },
]

// Mobile layout: sticky top brand bar, content in the middle, thumb-friendly tab bar at the bottom.
// Suspense lives INSIDE Layout so the header and bottom tab bar never vanish while switching tabs.
export default function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/dashboard'

  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50">
      {!isHome && (
        <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md">
          <img
            src="/main-logo.png"
            alt="Vimana logo"
            width="32"
            height="32"
            className="h-8 w-8 object-contain"
          />
          <span className="text-base font-bold tracking-tight text-slate-900">Vimana</span>
        </header>
      )}

      <main className="p-4 pb-28">
        <Suspense fallback={<p className="py-8 text-center text-sm text-slate-500">Loading...</p>}>
          <Outlet />
        </Suspense>
      </main>

      <nav
        aria-label="Main menu"
        className="fixed bottom-0 left-1/2 z-10 grid w-full max-w-md -translate-x-1/2 grid-cols-5 border-t border-slate-200/80 bg-white/90 px-2 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] backdrop-blur-md"
      >
        {TABS.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-1 text-[11px] transition active:scale-95 ${
                isActive ? 'font-semibold text-indigo-700' : 'font-medium text-slate-600 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`grid size-9 place-items-center rounded-xl border transition ${
                    isActive
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700 shadow-xs'
                      : 'border-white/80 bg-white/80 text-indigo-700 shadow-xs'
                  }`}
                >
                  {icon}
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
