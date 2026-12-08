import { useState } from 'react'
import { Button, ErrorText, Page, cardClass, inputClass, labelClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import useAction from '../hooks/useAction'
import useLoad from '../hooks/useLoad'
import usePageMeta from '../hooks/usePageMeta'
import { api } from '../services/api'

function RuleForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [sortOrder, setSortOrder] = useState(String(initial?.sort_order ?? 0))
  const { busy, error, run } = useAction()

  async function handleSubmit(e) {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanDescription = description.trim()
    if (!cleanTitle || !cleanDescription) return

    const ok = await run(() =>
      onSubmit({
        title: cleanTitle,
        description: cleanDescription,
        sort_order: Math.max(0, Number(sortOrder) || 0),
      }),
    )
    if (ok && !initial) {
      setTitle('')
      setDescription('')
      setSortOrder('0')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="rule-title" className={labelClass}>Rule title</label>
        <input
          id="rule-title"
          required
          maxLength={150}
          placeholder="e.g. Quiet hours after 10:30 PM"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="rule-desc" className={labelClass}>Details / Terms</label>
        <textarea
          id="rule-desc"
          required
          rows={3}
          maxLength={2000}
          placeholder="Write the full rule or terms for boarding members..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="rule-order" className={labelClass}>Display order (optional)</label>
        <input
          id="rule-order"
          inputMode="numeric"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value.replace(/\D/g, ''))}
          className={inputClass}
        />
      </div>

      <ErrorText text={error} />

      <div className={onCancel ? 'grid grid-cols-2 gap-2' : ''}>
        <Button type="submit" busy={busy} disabled={!title.trim() || !description.trim()}>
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

export default function Rules() {
  usePageMeta('House Rules | Vimana', '', true) // private: noindex

  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const { data: rules, error, reload } = useLoad('/rules')
  const { busy, error: actionError, run } = useAction()
  const [editingId, setEditingId] = useState(null)

  async function addRule(body) {
    await api('/admin/rules', { method: 'POST', body })
    reload()
  }

  async function saveRule(id, body) {
    await api(`/admin/rules/${id}`, { method: 'PUT', body })
    setEditingId(null)
    reload()
  }

  async function removeRule(id) {
    if (!window.confirm('Delete this rule?')) return
    await run(async () => {
      await api(`/admin/rules/${id}`, { method: 'DELETE' })
      if (editingId === id) setEditingId(null)
      reload()
    })
  }

  return (
    <Page title="House Rules & Terms">
      <ErrorText text={error || actionError} />

      {!rules ? (
        <p className="py-6 text-center text-sm text-slate-500">Loading rules...</p>
      ) : rules.length === 0 ? (
        <section className={`${cardClass} py-8 text-center`}>
          <p className="font-semibold text-slate-800">No rules added yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Use the form below to add the boarding house rules and terms.'
              : 'The admin has not published any house rules yet.'}
          </p>
        </section>
      ) : (
        <ol className="space-y-3">
          {rules.map((rule, index) => (
            <li key={rule.id} className={cardClass}>
              {isAdmin && editingId === rule.id ? (
                <RuleForm
                  initial={rule}
                  submitLabel="Save changes"
                  onSubmit={(body) => saveRule(rule.id, body)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold text-slate-900">
                      <span className="mr-1.5 text-indigo-700">{index + 1}.</span>
                      {rule.title}
                    </h2>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {rule.description}
                  </p>
                  {isAdmin && (
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <Button variant="light" busy={busy} onClick={() => setEditingId(rule.id)}>
                        Edit
                      </Button>
                      <Button variant="danger" busy={busy} onClick={() => removeRule(rule.id)}>
                        Delete
                      </Button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      {isAdmin && (
        <section className={`${cardClass} space-y-3`}>
          <h2 className="font-semibold text-slate-900">Add new rule</h2>
          <RuleForm submitLabel="Add rule" onSubmit={addRule} />
        </section>
      )}
    </Page>
  )
}
