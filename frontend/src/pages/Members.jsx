import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, ErrorText, Page, cardClass, inputClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import useAction from '../hooks/useAction'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'
import { api } from '../services/api'

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0][0] || '?').toUpperCase()
}

function MemberNoteEditor({ memberId, initialNote, onSave, onCancel }) {
  const [text, setText] = useState(initialNote || '')
  const { busy, error, run } = useAction()

  async function submit(e) {
    e.preventDefault()
    const clean = text.trim()
    if (!clean) return
    await run(() => onSave(memberId, clean))
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <label htmlFor={`note-${memberId}`} className="block text-xs font-medium text-slate-600">
        Personal note (only visible to you)
      </label>
      <textarea
        id={`note-${memberId}`}
        rows={2}
        maxLength={500}
        required
        placeholder="Write something special to remember..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={inputClass}
      />
      <ErrorText text={error} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" busy={busy} disabled={!text.trim()}>
          Save note
        </Button>
        <Button variant="light" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default function Members() {
  usePageMeta('House Members | Vimana', '', true) // private: noindex

  const { user } = useAuth()
  const { data: members, error } = useLoad('/members')
  const notesRes = useLoad('/members/notes')
  const { busy, error: actionError, run } = useAction()
  const [editingId, setEditingId] = useState(null)

  const noteByUser = {}
  for (const item of notesRes.data || []) {
    noteByUser[item.target_user_id] = item.note
  }

  async function saveNote(memberId, note) {
    await api(`/members/${memberId}/note`, { method: 'PUT', body: { note } })
    setEditingId(null)
    notesRes.reload()
  }

  async function removeNote(memberId) {
    await run(async () => {
      await api(`/members/${memberId}/note`, { method: 'DELETE' })
      if (editingId === memberId) setEditingId(null)
      notesRes.reload()
    })
  }

  return (
    <Page title="House Members">
      <ErrorText text={error || notesRes.error || actionError} />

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
              const note = noteByUser[member.id] || ''
              const isEditing = editingId === member.id

              return (
                <li key={member.id} className={cardClass}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                        {getInitials(member.name)}
                      </span>
                      <span className="truncate text-base font-semibold text-slate-900">{member.name}</span>
                    </div>

                    {isMe ? (
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        You
                      </span>
                    ) : (
                      !isEditing && (
                        <button
                          type="button"
                          onClick={() => setEditingId(member.id)}
                          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          {note ? 'Edit note' : '+ Add note'}
                        </button>
                      )
                    )}
                  </div>

                  {!isMe && note && !isEditing && (
                    <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-slate-700">
                      <p className="min-w-0 whitespace-pre-line leading-relaxed">{note}</p>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeNote(member.id)}
                        className="shrink-0 font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}

                  {!isMe && isEditing && (
                    <MemberNoteEditor
                      key={`${member.id}-${note}`}
                      memberId={member.id}
                      initialNote={note}
                      onSave={saveNote}
                      onCancel={() => setEditingId(null)}
                    />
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
