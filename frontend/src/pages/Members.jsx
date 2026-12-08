import { Link } from 'react-router-dom'
import { ErrorText, Page, cardClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0][0] || '?').toUpperCase()
}

export default function Members() {
  usePageMeta('House Members | Vimana', '', true) // private: noindex

  const { user } = useAuth()
  const { data: members, error } = useLoad('/members')

  return (
    <Page title="House Members">
      <ErrorText text={error} />

      {!members ? (
        <p className="py-6 text-center text-sm text-slate-500">Loading members...</p>
      ) : members.length === 0 ? (
        <section className={`${cardClass} py-8 text-center`}>
          <p className="font-semibold text-slate-800">No active members found</p>
        </section>
      ) : (
        <>
          <p className="text-xs font-medium text-slate-500">
            {members.length} active {members.length === 1 ? 'member' : 'members'}
          </p>

          <ul className="space-y-2.5">
            {members.map((member) => {
              const isMe = member.id === user.id
              return (
                <li key={member.id} className={`${cardClass} flex items-center justify-between gap-3`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                      {getInitials(member.name)}
                    </span>
                    <span className="truncate text-base font-semibold text-slate-900">{member.name}</span>
                  </div>

                  {isMe && (
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      You
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      {user.role === 'admin' && (
        <Link to="/admin" className={`${cardClass} block text-center text-sm font-semibold text-indigo-700 hover:bg-slate-50`}>
          Add or manage members in Admin →
        </Link>
      )}
    </Page>
  )
}
