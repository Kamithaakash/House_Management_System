import { useEffect, useState } from 'react'
import { Button, ErrorText, Page, cardClass, inputClass, labelClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import useAction from '../hooks/useAction'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'
import { api } from '../services/api'

function NoticeForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [message, setMessage] = useState(initial?.message ?? '')
  const { busy, error, run } = useAction()

  async function handleSubmit(e) {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanMessage = message.trim()
    if (!cleanTitle || !cleanMessage) return

    const ok = await run(() => onSubmit({ title: cleanTitle, message: cleanMessage }))
    if (ok && !initial) {
      setTitle('')
      setMessage('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="notice-title" className={labelClass}>Title</label>
        <input
          id="notice-title"
          required
          maxLength={120}
          placeholder="e.g. Water tank cleaning tomorrow"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="notice-msg" className={labelClass}>Announcement</label>
        <textarea
          id="notice-msg"
          required
          rows={3}
          maxLength={1000}
          placeholder="Write the full announcement for house members..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={inputClass}
        />
      </div>

      <ErrorText text={error} />

      <div className={onCancel ? 'grid grid-cols-2 gap-2' : ''}>
        <Button type="submit" busy={busy} disabled={!title.trim() || !message.trim()}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="light" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}

export default function Notices() {
  usePageMeta('House Notices | Vimana', '', true) // private: noindex

  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const { data: notices, error, reload } = useLoad('/notices')
  const { busy, error: actionError, run } = useAction()
  const [editingId, setEditingId] = useState(null)

  // Mark all currently loaded notices as seen for this user
  useEffect(() => {
    if (!notices || notices.length === 0 || !user?.id) return
    const latest = notices.reduce(
      (max, n) => (n.updated_at > max ? n.updated_at : max),
      notices[0].updated_at,
    )
    localStorage.setItem(`vimana_notices_seen_${user.id}`, latest)
  }, [notices, user?.id])

  async function addNotice(body) {
    await api('/admin/notices', { method: 'POST', body })
    reload()
  }

  async function saveNotice(id, body) {
    await api(`/admin/notices/${id}`, { method: 'PUT', body })
    setEditingId(null)
    reload()
  }

  async function removeNotice(id) {
    if (!window.confirm('Delete this notice?')) return
    await run(async () => {
      await api(`/admin/notices/${id}`, { method: 'DELETE' })
      if (editingId === id) setEditingId(null)
      reload()
    })
  }

  return (
    <Page title="House Notices">
      <ErrorText text={error || actionError} />

      {!notices ? (
        <p className="py-6 text-center text-sm text-slate-500">Loading notices...</p>
      ) : notices.length === 0 ? (
        <section className={`${cardClass} py-8 text-center`}>
          <p className="font-semibold text-slate-800">No announcements yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Use the form below to post a house announcement.'
              : 'There are no house notices right now.'}
          </p>
        </section>
      ) : (
        <ul className="space-y-3">
          {notices.map((notice) => (
            <li key={notice.id} className={cardClass}>
              {isAdmin && editingId === notice.id ? (
                <NoticeForm
                  initial={notice}
                  submitLabel="Save changes"
                  onSubmit={(body) => saveNotice(notice.id, body)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{notice.title}</h2>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400">
                      {notice.updated_at.slice(0, 10)}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {notice.message}
                  </p>
                  {isAdmin && (
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <Button variant="light" busy={busy} onClick={() => setEditingId(notice.id)}>
                        Edit
                      </Button>
                      <Button variant="danger" busy={busy} onClick={() => removeNotice(notice.id)}>
                        Delete
                      </Button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <section className={`${cardClass} space-y-3`}>
          <h2 className="font-semibold text-slate-900">Post new notice</h2>
          <NoticeForm submitLabel="Post notice" onSubmit={addNotice} />
        </section>
      )}
    </Page>
  )
}
