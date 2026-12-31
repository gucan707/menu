import { Progress } from './Feedback'
import { useState } from 'react'
import { Check, Pencil, Plus, Search, Trash, X } from 'lucide-react'
import { type Quote } from './shared'

type Action = (url: string, data?: unknown, del?: boolean) => Promise<boolean>

export function QuotesPanel({
  quotes,
  act,
  pending,
}: {
  quotes: Quote[]
  act: Action
  pending: string
}) {
  const busy = !!pending
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'on' | 'off'>('all')
  const [editing, setEditing] = useState<{
    id: number
    text: string
    active: boolean
  } | null>(null)

  const enabledCount = quotes.filter((q) => q.active).length
  const query = search.trim().toLowerCase()
  const visible = quotes.filter((q) => {
    if (filter === 'on' && !q.active) return false
    if (filter === 'off' && q.active) return false
    if (query && !q.text.toLowerCase().includes(query)) return false
    return true
  })

  async function addNew(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    if (await act('quotes/0', { text, active: true })) setDraft('')
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing || !editing.text.trim() || busy) return
    if (
      await act('quotes/' + editing.id, {
        text: editing.text.trim(),
        active: editing.active,
      })
    )
      setEditing(null)
  }

  return (
    <section className="panel quote-manager">
      <div className="line">
        <div>
          <h2>熊猫大厨语录</h2>
          <small>
            共 {quotes.length} 条 · 启用中 {enabledCount}{' '}
            条（客人进菜单或点气泡会随机展示）
          </small>
        </div>
      </div>

      <form className="quote-add" onSubmit={addNew}>
        <input
          placeholder="写一条新的无厘头语录，回车直接添加"
          maxLength={120}
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="primary" disabled={busy || !draft.trim()}>
          {pending === 'quotes/0' ? (
            <Progress>添加中</Progress>
          ) : (
            <>
              <Plus size={16} />
              添加语录
            </>
          )}
        </button>
      </form>

      <div className="quote-controls">
        <div className="findfood grow">
          <Search size={16} />
          <input
            type="search"
            placeholder="搜语录关键词…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="chips">
          {(
            [
              ['all', `全部 ${quotes.length}`],
              ['on', `启用 ${enabledCount}`],
              ['off', `停用 ${quotes.length - enabledCount}`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="quote-list">
        {visible.map((q) => {
          const isEditing = editing?.id === q.id
          return (
            <div
              className={'quote-row' + (q.active ? '' : ' muted-row')}
              key={q.id}
            >
              {isEditing ? (
                <form className="quote-edit-form" onSubmit={saveEdit}>
                  <input
                    maxLength={120}
                    autoFocus
                    value={editing.text}
                    disabled={busy}
                    onChange={(e) =>
                      setEditing({ ...editing, text: e.target.value })
                    }
                  />
                  <button
                    className="primary"
                    type="submit"
                    disabled={busy || !editing.text.trim()}
                  >
                    {pending === 'quotes/' + q.id ? (
                      <Progress>保存中</Progress>
                    ) : (
                      <>
                        <Check size={15} />
                        保存
                      </>
                    )}
                  </button>
                  <button
                    className="soft"
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(null)}
                  >
                    <X size={15} />
                    取消
                  </button>
                </form>
              ) : (
                <>
                  <div className="quote-text">{q.text}</div>
                  <div className="quote-actions">
                    <button
                      type="button"
                      className={'quote-toggle' + (q.active ? ' on' : '')}
                      disabled={busy}
                      onClick={() =>
                        act('quotes/' + q.id, {
                          text: q.text,
                          active: !q.active,
                        })
                      }
                    >
                      {pending === 'quotes/' + q.id ? (
                        <Progress />
                      ) : q.active ? (
                        '启用中'
                      ) : (
                        '已停用'
                      )}
                    </button>
                    <button
                      type="button"
                      className="icon"
                      aria-label="编辑语录"
                      disabled={busy}
                      onClick={() => setEditing({ ...q })}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon"
                      aria-label="删除语录"
                      disabled={busy}
                      onClick={() => {
                        if (confirm('删除这条语录？'))
                          act('quotes/' + q.id, undefined, true)
                      }}
                    >
                      {pending === 'delete:quotes/' + q.id ? (
                        <Progress />
                      ) : (
                        <Trash size={15} />
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        })}
        {!visible.length && <div className="empty">没有匹配的语录</div>}
      </div>
    </section>
  )
}
