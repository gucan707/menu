import { apiBase } from './endpoints'
import { Progress } from './Feedback'
import { useState, useRef, useEffect } from 'react'
import {
  Check,
  Download,
  FileArchive,
  Pencil,
  Plus,
  Search,
  Trash,
  X,
} from 'lucide-react'
import {
  api,
  Sheet,
  type Ingredient,
  type PantryItem,
  type Message,
} from './shared'
import './ingredients.css'
import { convertAmount, inSmallUnits, smallUnit, units } from './units'

const normalize = (s: string) => s.trim().normalize('NFKC').toLowerCase()
function UnitHints() {
  return (
    <datalist id="common-units">
      {units.map((u) => (
        <option key={u} value={u} />
      ))}
    </datalist>
  )
}

export function IngredientPicker({
  pending,
  items,
  chosen,
  change,
}: {
  items: PantryItem[]
  pending: (value: boolean) => void
  chosen: Ingredient[]
  change: (next: Ingredient[]) => void
}) {
  const [text, set] = useState(''),
    [more, show] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [batch, showBatch] = useState(false)
  const [pasted, paste] = useState('')
  const [warning, warn] = useState('')
  const [highlight, mark] = useState<string[]>([])
  const [unitHints, setUnitHints] = useState(new Map<string, string>())
  const [deleted, remember] = useState<{ index: number; item: Ingredient }>()
  const amounts = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => {
    if (!highlight.length) return
    const timer = setTimeout(() => mark([]), 2000)
    return () => clearTimeout(timer)
  }, [highlight])
  function bulk() {
    const list: Ingredient[] = []
    const names = new Set(chosen.map((x) => normalize(x.name)))
    for (const line of pasted.split(/[\n,，;；、]+/)) {
      const clean = line.normalize('NFKC').trim()
      if (!clean) continue
      if (/[-−]\s*\d|\d\s*\/\s*\d/.test(clean))
        return warn('请把「' + clean + '」的用量写成正数或小数')
      const parts = clean.match(/^(.+?)\s*(\d+(?:\.\d+)?)\s*([^\d\s]{0,10})$/)
      const name = (parts?.[1] || clean.replace(/适量$/, '')).trim()
      const amount = parts ? Number(parts[2]) : null
      const key = normalize(name)
      if (
        !key ||
        name.length > 32 ||
        (amount !== null && (amount <= 0 || amount > 100000))
      )
        return warn('请检查「' + clean + '」的名称和用量')
      if (names.has(key))
        return warn('「' + name + '」重复了，请合并用量或删除重复项')
      names.add(key)
      const item = items.find((x) => normalize(x.name) === key)
      const ingredient = inSmallUnits({
        id: item?.id,
        name: item?.name || name,
        amount,
        unit: parts?.[3] || item?.unit || '',
      })
      if (ingredient.amount !== null && ingredient.amount > 100000)
        return warn('「' + clean + '」换算后超过用量上限，请检查。')
      list.push(ingredient)
    }
    if (!list.length || list.length + chosen.length > 50)
      return warn('请填写食材，每道菜最多 50 种')
    change([...chosen, ...list])
    mark(list.map((x) => x.name))
    pending(false)
    paste('')
    showBatch(false)
    set('')
    show(false)
  }
  const query = normalize(text)
  const ordered = [...items].sort(
    (a, b) =>
      b.dishes.length - a.dishes.length || a.name.localeCompare(b.name, 'zh'),
  )
  const results = ordered.filter((i) => normalize(i.name).includes(query))
  const match = (name: string) =>
    chosen.findIndex((i) => normalize(i.name) === normalize(name))
  const exact = items.find((i) => normalize(i.name) === query)
  function add(name: string, item?: PantryItem) {
    if (!name || match(name) !== -1 || chosen.length >= 50) return
    change([
      ...chosen,
      { id: item?.id, name, unit: item?.unit || '', amount: null },
    ])
    set('')
    mark([name])
    if (query) input.current?.focus({ preventScroll: true })
  }
  function patch(index: number, delta: Partial<Ingredient>) {
    change(chosen.map((v, k) => (index === k ? { ...v, ...delta } : v)))
  }
  function hint(name: string, message?: string) {
    setUnitHints((prev) => {
      const next = new Map(prev)
      if (message) next.set(name, message)
      else next.delete(name)
      return next
    })
  }
  function switchUnit(i: number, unit: string) {
    const item = chosen[i]
    const amount = convertAmount(item.amount, item.unit, unit)
    const previous = String(item.amount) + item.unit
    if (amount !== null && amount > 100000) {
      hint(item.name, '换算后超过用量上限，已保留 ' + previous)
      return
    }
    hint(
      item.name,
      amount === null && item.amount !== null
        ? previous + ' 无法自动换算，请重新填写用量，留空按适量。'
        : undefined,
    )
    patch(i, { unit, amount })
  }
  return (
    <section className="recipe-pick">
      <div className="line">
        <h3>
          每份食材 <small>选填 · 已选 {chosen.length} 种</small>
        </h3>
        <button
          type="button"
          className="link"
          onClick={() => {
            warn('')
            if (batch && pasted.trim() && !confirm('放弃尚未加入的食材吗？'))
              return
            if (batch) {
              paste('')
              pending(false)
            }
            showBatch(!batch)
          }}
        >
          {batch ? '收起' : '批量粘贴'}
        </button>
      </div>
      {batch && (
        <div className="batch">
          <small>每行一种，例如「土豆 2个」，用量可不填。</small>
          <textarea
            aria-label="批量填写食材"
            value={pasted}
            onChange={(e) => {
              pending(!!e.target.value.trim())
              paste(e.target.value)
              warn('')
            }}
            placeholder={'土豆 2个\n胡萝卜 150克\n盐 适量'}
          />
          {warning && <p role="alert">{warning}</p>}
          <button type="button" className="soft" onClick={bulk}>
            加入食材
          </button>
        </div>
      )}
      <div className="findfood">
        <Search size={17} />
        <input
          aria-label="搜索或新增食材"
          ref={input}
          type="search"
          placeholder="搜索食材，找不到可直接新增"
          maxLength={32}
          value={text}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              if (query) {
                const found =
                  exact || (results.length === 1 ? results[0] : undefined)
                add(found?.name || text.trim(), found)
              }
            }
          }}
        />
      </div>
      <div className="pick-results">
        {!query && (
          <div className="line">
            <small>{more ? '全部食材' : '常用食材'}</small>
            {ordered.length > 8 && (
              <button
                type="button"
                className="link"
                onClick={() => show(!more)}
              >
                {more ? '收起' : '全部 ' + items.length + ' 种'}
              </button>
            )}
          </div>
        )}
        <div className="pick-chips">
          {(query || more ? results : results.slice(0, 8)).map((i) => {
            const added = match(i.name) !== -1
            return (
              <button
                type="button"
                key={i.id}
                aria-pressed={added}
                disabled={added || chosen.length >= 50}
                onClick={() => add(i.name, i)}
              >
                {added ? <Check /> : <Plus />}
                {i.name}
              </button>
            )
          })}
          {query && !exact && match(text) < 0 && (
            <button
              type="button"
              disabled={chosen.length >= 50}
              className="new-ingredient"
              onClick={() => add(text.trim())}
            >
              <Plus />
              新增并选用「{text.trim()}」
            </button>
          )}
          {query && match(text) >= 0 && !exact && <small>已经选过了</small>}
        </div>
      </div>
      {deleted && (
        <div className="undo">
          已移除{deleted.item.name}
          <button
            type="button"
            disabled={chosen.length >= 50 || match(deleted.item.name) !== -1}
            onClick={() => {
              const next = [...chosen]
              next.splice(deleted.index, 0, deleted.item)
              change(next)
              mark([deleted.item.name])
              remember(undefined)
            }}
          >
            撤销
          </button>
          <button
            type="button"
            aria-label="关闭移除提示"
            onClick={() => remember(undefined)}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {chosen.length > 0 && (
        <div className="amounts">
          <div>
            <small>食材</small>
            <small>用量</small>
            <small>单位</small>
          </div>
          {chosen.map((item, i) => (
            <div
              className={highlight.includes(item.name) ? 'fresh' : ''}
              key={item.id ?? item.name}
            >
              <b>
                {item.name}
                {!item.id && <small>新</small>}
              </b>
              <input
                type="number"
                inputMode="decimal"
                ref={(el) => {
                  amounts.current[i] = el
                }}
                enterKeyHint={i + 1 < chosen.length ? 'next' : 'done'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    const next = amounts.current[i + 1]
                    if (next) {
                      next.focus()
                      next.select()
                    } else e.currentTarget.blur()
                  }
                }}
                aria-label={item.name + '用量'}
                placeholder="适量"
                min="0.000001"
                max={100000}
                step="any"
                value={item.amount ?? ''}
                onChange={(e) => {
                  hint(item.name)
                  patch(i, {
                    amount:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }}
              />
              <select
                aria-label={item.name + '单位'}
                value={item.unit}
                onChange={(e) => switchUnit(i, e.target.value)}
              >
                <option value="">无</option>
                {[
                  ...new Set([
                    ...units,
                    item.unit,
                    items.find((x) => x.id === item.id)?.unit,
                  ]),
                ].map(
                  (u) =>
                    u && (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ),
                )}
              </select>
              <button
                className="icon"
                type="button"
                aria-label={'移除' + item.name}
                onClick={() => {
                  hint(item.name)
                  remember({ index: i, item })
                  change(chosen.filter((_, k) => i !== k))
                }}
              >
                <X />
              </button>
              {unitHints.has(item.name) && (
                <small role="status" className="unit-hint">
                  {unitHints.get(item.name)}
                </small>
              )}
            </div>
          ))}
          {chosen.some((i) => !i.id) && (
            <small>保存菜品时，新食材和单位会一起加入食材库。</small>
          )}
        </div>
      )}
    </section>
  )
}

export function Pantry({
  items,
  reload,
  say,
}: {
  items: PantryItem[]
  reload: () => Promise<unknown>
  say: Message
}) {
  const [text, set] = useState('')
  const [draft, edit] = useState<PantryItem>(),
    [error, fail] = useState(''),
    [operation, wait] = useState('')
  const busy = !!operation
  const rows = items
    .filter((i) => normalize(i.name).includes(normalize(text)))
    .sort(
      (a, b) =>
        b.dishes.length - a.dishes.length || a.name.localeCompare(b.name, 'zh'),
    )
  async function submit(remove = false) {
    if (!draft || busy) return
    if (remove && !confirm('确认从食材库删除「' + draft.name + '」？')) return
    wait(remove ? 'delete' : 'save')
    fail('')
    try {
      await api(
        'admin/ingredients/' + draft.id,
        remove ? undefined : { name: draft.name, unit: smallUnit(draft.unit) },
        remove ? 'DELETE' : 'POST',
      )
      await reload()
      edit(undefined)
      set('')
      say(remove ? '已删除' : '食材已保存')
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait('')
    }
  }
  return (
    <>
      <div className="line toolbar section-heading">
        <h2>食材库 · {items.length}</h2>
        <button
          className="primary"
          onClick={() => {
            fail('')
            edit({ id: 0, name: text.trim(), unit: '', dishes: [] })
          }}
        >
          <Plus />
          新增食材
        </button>
      </div>
      <input
        type="search"
        placeholder="搜索食材"
        value={text}
        maxLength={32}
        onChange={(e) => set(e.target.value)}
      />
      <div className="panel">
        {rows.map((i) => (
          <button
            className="row"
            key={i.id}
            onClick={() => {
              fail('')
              edit(i)
            }}
          >
            <b>{i.name}</b>
            <small>{i.unit || '无默认单位'}</small>
            <span className="spacer" />
            <small>{i.dishes.length} 道菜</small>
            <Pencil size={16} />
          </button>
        ))}
        {!rows.length && <p>没有找到，可以直接新增。</p>}
      </div>
      {draft && (
        <Sheet
          dirty={
            draft.id
              ? items.find((x) => x.id === draft.id) !== draft
              : !!(draft.name || draft.unit)
          }
          title={draft.id ? '编辑食材' : '新增食材'}
          busy={busy}
          close={() => edit(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <div className="body" inert={busy}>
              <label>
                食材名称
                <input
                  required
                  maxLength={32}
                  value={draft.name}
                  onChange={(e) => edit({ ...draft, name: e.target.value })}
                />
              </label>
              <label>
                默认单位 <small>可选，也可自定义</small>
                <input
                  list="common-units"
                  maxLength={10}
                  placeholder="例如 克、个、片"
                  value={draft.unit}
                  onBlur={() => {
                    const unit = smallUnit(draft.unit)
                    if (unit !== draft.unit) edit({ ...draft, unit })
                  }}
                  onChange={(e) => edit({ ...draft, unit: e.target.value })}
                />
              </label>
              <UnitHints />
              <div className="pick-chips">
                {units.map((u) => (
                  <button
                    type="button"
                    key={u}
                    aria-pressed={draft.unit === u}
                    onClick={() => edit({ ...draft, unit: u })}
                  >
                    {u}
                  </button>
                ))}
              </div>
              {!!draft.dishes.length && (
                <p className="muted">
                  改名会同步至{draft.dishes.join('、')}
                  。修改默认单位不会改变已有菜谱的用量和单位。删除前，请先从这些菜品中移除该食材。
                </p>
              )}
              {error && <p role="alert">{error}</p>}
            </div>
            <footer>
              {!!draft.id && !draft.dishes.length && (
                <button
                  type="button"
                  className="soft"
                  onClick={() => submit(true)}
                  disabled={busy}
                >
                  {operation === 'delete' ? (
                    <Progress>删除中</Progress>
                  ) : (
                    <>
                      <Trash />
                      删除
                    </>
                  )}
                </button>
              )}
              <button
                className="primary grow"
                disabled={busy || !draft.name.trim()}
              >
                {operation === 'save' ? (
                  <Progress>保存中</Progress>
                ) : (
                  '保存食材'
                )}
              </button>
            </footer>
          </form>
        </Sheet>
      )}
    </>
  )
}

export function ExportButton() {
  const [open, toggle] = useState(false),
    [format, wait] = useState(''),
    [error, fail] = useState('')
  const busy = !!format
  async function download(type: 'zip' | 'json') {
    if (busy) return
    wait(type)
    fail('')
    try {
      const r = await fetch(
        apiBase + (type === 'zip' ? 'admin/export.zip' : 'admin/export'),
        { credentials: 'include', signal: AbortSignal.timeout(300000) },
      )
      if (!r.ok)
        throw Error(
          (await r.json().catch(() => null))?.detail || '导出失败，请稍后重试',
        )
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await r.blob())
      link.download =
        r.headers
          .get('content-disposition')
          ?.match(/filename="([^"]+)"/)?.[1] || 'menu.' + type
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      toggle(false)
    } catch (e) {
      fail(
        (e as Error).name === 'TimeoutError'
          ? '导出超时，请稍后重试。'
          : e instanceof TypeError
            ? '下载失败，请检查网络。'
            : (e as Error).message,
      )
    } finally {
      wait('')
    }
  }
  return (
    <>
      <button
        className="link"
        onClick={() => {
          fail('')
          toggle(true)
        }}
      >
        <Download />
        导出数据
      </button>
      {open && (
        <Sheet title="导出全部数据" busy={busy} close={() => toggle(false)}>
          <div className="body">
            <b>完整压缩包 · ZIP</b>
            <p className="muted">
              包含 SQLite 快照、JSON、菜品图片和文件清单。
            </p>
            <ul>
              <li>分类、菜谱、食材库、用量、选项与厨师备注</li>
              <li>全部饭局、订单、口味、留言和通知记录</li>
              <li>最终菜单、采购清单和勾选状态</li>
            </ul>
            <p className="muted">
              导出含客人隐私，请妥善保管。不会导出登录会话、原邀请口令、密钥或未关联的旧图。
            </p>
            <button
              className="link"
              disabled={busy}
              onClick={() => download('json')}
            >
              {format === 'json' ? (
                <Progress>正在导出 JSON</Progress>
              ) : (
                '仅下载 JSON（不含图片）'
              )}
            </button>
            {error && <p role="alert">{error}</p>}
          </div>
          <footer>
            <button
              className="primary wide"
              onClick={() => download('zip')}
              disabled={busy}
            >
              {format === 'zip' ? (
                <Progress>正在打包，请稍候…</Progress>
              ) : (
                <>
                  <FileArchive />
                  下载完整 ZIP
                </>
              )}
            </button>
          </footer>
        </Sheet>
      )}
    </>
  )
}
