import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import {
  Check,
  ChefHat,
  ClipboardList,
  Link2,
  CookingPot,
  Heart,
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react'
import {
  api,
  when,
  partySize,
  copy,
  Sheet,
  OrderView,
  type Dish,
  type Message,
  type GuestData,
  type Receipt,
} from './shared'
import { Panda, Art } from './Art'
import { DishBrowser, DishOptions, useDishFilters } from './DishBrowser'
import './style.css'

const Admin = lazy(() => import('./Admin'))
const invite = location.pathname.startsWith('/i/')
  ? location.pathname.slice(3)
  : ''
const FALLBACK_QUOTES = [
  '本店荣获我家客厅米其林零星推荐',
  '欢迎光临熊猫大酒楼，本店免单，但洗碗名额有限，先到先得',
  '本店所有菜品均采用大概、好像、差不多精准调味法',
]

type Pick = { id: number; answers: Record<string, string[]> }
const key = 'bear-menu-v1:' + invite

function load<T>(name: string, defaultValue: T): T {
  try {
    return JSON.parse(localStorage.getItem(name) ?? 'null') ?? defaultValue
  } catch {
    return defaultValue
  }
}
function save(name: string, value: unknown) {
  try {
    localStorage.setItem(name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
function proof() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
}
function hasRequired(d: Dish) {
  return d.options.some((o) => o.required)
}
function pickRandomQuote(pool: string[], prev?: string) {
  const list = pool.length ? pool : FALLBACK_QUOTES
  if (list.length === 1) return list[0]
  const candidates = list.filter((q) => q !== prev)
  const source = candidates.length ? candidates : list
  return source[Math.floor(Math.random() * source.length)]
}
function shortAnswers(item: Pick) {
  return Object.entries(item.answers)
    .filter(([, v]) => v.length)
    .map(([k, v]) => (k === '备注' ? v[0] : v.join('·')))
    .join(' · ')
}
function labels(item: Pick) {
  return Object.entries(item.answers)
    .filter(([, v]) => v.length)
    .map(([k, v]) => k + '：' + v.join('、'))
}

function App() {
  const [tip, setTip] = useState('')
  const timer = useRef(0)
  function say(s: string) {
    setTip(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTip(''), 2800)
  }
  return (
    <>
      {location.pathname === '/admin' ? (
        <Suspense fallback={<p className="empty">正在打开厨房…</p>}>
          <Admin say={say} />
        </Suspense>
      ) : (
        <Menu say={say} />
      )}
      <div id="toast" role="status" className={tip ? 'visible' : ''}>
        {tip}
      </div>
    </>
  )
}

function InviteActions({ token }: { token: string }) {
  const [feedback, setFeedback] = useState('')
  const path = '/i/' + encodeURIComponent(token)
  return (
    <div className="invite-actions">
      <button
        className="soft"
        onClick={() =>
          copy(location.origin + path, () => setFeedback('链接已复制'))
        }
      >
        <Link2 size={16} />{' '}
        <span role="status">{feedback || '复制邀请链接'}</span>
      </button>
      <a className="primary" href={path}>
        进入饭局 <ArrowRight size={16} />
      </a>
    </div>
  )
}

function Menu({ say }: { say: Message }) {
  const [data, setData] = useState<GuestData>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0)
  const filters = useDishFilters()
  const { setCat, setSearch } = filters
  const [current, setCurrent] = useState<Dish>()
  const [checkout, setCheckout] = useState(false)
  const [cart, setCart] = useState<Pick[]>(() => load(key, []))
  const [removed, setRemoved] = useState<{ pick: Pick; index: number }>()
  const cartTimer = useRef(0)
  useEffect(() => () => clearTimeout(cartTimer.current), [])
  const [orders, setOrders] = useState<Receipt[]>(() =>
    load('bear-receipts', []),
  )
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [success, setSuccess] = useState<{ title: string; token: string }>()
  const [quote, setQuote] = useState('')
  const [quoteBump, setQuoteBump] = useState(0)
  const [nonce, setNonce] = useState<string>(() =>
    load(key + ':proof', proof()),
  )

  async function refresh() {
    try {
      const result = await api<GuestData>(
        'menu?token=' + encodeURIComponent(invite),
      )
      setData(result)
      setQuote((prev) => {
        const pool = result.quotes?.length ? result.quotes : FALLBACK_QUOTES
        return prev && pool.includes(prev) ? prev : pickRandomQuote(pool)
      })
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    refresh()
    const poll = window.setInterval(() => {
      if (!document.hidden) refresh()
    }, 30000)
    return () => clearInterval(poll)
  }, [])

  function rollQuote() {
    const pool = data?.quotes?.length ? data.quotes : FALLBACK_QUOTES
    setQuote((prev) => pickRandomQuote(pool, prev))
    setQuoteBump((n) => n + 1)
  }

  function update(next: Pick[]) {
    setCart(next)
    save(key, next)
    setProblem('')
    const nextNonce = proof()
    setNonce(nextNonce)
    save(key + ':proof', nextNonce)
  }

  const canOrder = invite ? !!data?.meal?.opened : !!data
  function add(d: Dish) {
    if (!canOrder || hasRequired(d) || cart.some((x) => x.id === d.id))
      return setCurrent(d)
    setRemoved(undefined)
    update([...cart, { id: d.id, answers: {} }])
  }
  function remove(id: number) {
    const index = cart.findIndex((x) => x.id === id)
    if (index < 0) return
    setRemoved({ pick: cart[index], index })
    clearTimeout(cartTimer.current)
    cartTimer.current = window.setTimeout(() => setRemoved(undefined), 6500)
    update(cart.filter((x) => x.id !== id))
  }
  function go(n: number) {
    setTab(n)
    refresh()
    window.scrollTo(0, 0)
  }

  if (!data)
    return (
      <div className="empty screen-empty">
        <span className="panda-frame lg">
          <Panda />
        </span>
        <h3>{error || '熊猫大酒楼开门中…'}</h3>
        {error && (
          <a className="soft" href="/">
            看看常驻菜单
          </a>
        )}
      </div>
    )

  const { meal, counts, total, dishes, categories } = data
  const selected = (id: number) => cart.find((x) => x.id === id)
  const dish = (id: number) => dishes.find((x) => x.id === id)
  const undo = removed && canOrder && (
    <div className="undo" role="status">
      已移除{dish(removed.pick.id)?.name}
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          const next = [...cart]
          next.splice(removed.index, 0, removed.pick)
          update(next)
          setRemoved(undefined)
        }}
      >
        撤销
      </button>
    </div>
  )
  async function submit() {
    if (busy || !canOrder || !cart.length) return
    setBusy(true)
    setProblem('')
    try {
      save(key + ':proof', nonce)
      const payload = { items: cart, name, note, proof: nonce }
      const result = meal
        ? {
            ...(await api<{ id: number }>('orders/' + meal.token, payload)),
            token: meal.token,
            title: meal.title,
          }
        : await api<{ id: number; token: string; title: string }>(
            'orders',
            payload,
          )
      const next = [
        {
          id: result.id,
          meal: result.title,
          invite: result.token,
          name,
          note,
          items: cart.map((x) => ({
            id: x.id,
            name: dish(x.id)?.name || '已下架',
            choices: labels(x),
          })),
          updated: Date.now() / 1000,
        },
        ...orders.filter((r) => r.id !== result.id),
      ].slice(0, 80)
      setOrders(next)
      if (!save('bear-receipts', next)) say('已提交，浏览器不允许保存本机记录')
      update([])
      setName('')
      setNote('')
      setCheckout(false)
      setSuccess(result)
      setRemoved(undefined)
      setSearch('')
      setCat(0)
      refresh()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function renderAction(d: Dish, follow = false) {
    if (!canOrder) return null
    const picked = !!selected(d.id)
    const label = picked
      ? '已选'
      : hasRequired(d)
        ? '选口味'
        : follow
          ? '我也要'
          : ''
    return (
      <button
        type="button"
        className={'quick' + (picked ? ' picked' : '') + (label ? ' spec' : '')}
        aria-label={
          picked
            ? '修改' + d.name + '口味'
            : label
              ? d.name + '，' + label
              : '加入' + d.name
        }
        onClick={() => add(d)}
      >
        {picked ? <Check size={16} /> : !hasRequired(d) && <Plus size={18} />}
        {label}
      </button>
    )
  }

  return (
    <>
      <header className="top guest-top">
        <div className="wrap">
          <div className="head-main">
            <button
              type="button"
              className="brand-block"
              onClick={rollQuote}
              title="点熊猫换一句语录"
            >
              <span className="panda-frame">
                <Panda wink={quoteBump % 4 === 3} />
              </span>
              <span className="brand-copy">
                <b>熊猫大酒楼</b>
              </span>
            </button>

            <div className="head-right">
              <nav className="pill-nav" aria-label="主导航">
                {(
                  [
                    [0, '菜单'],
                    [1, '大家想吃'],
                    [2, '订单'],
                  ] as const
                )
                  .filter(([idx]) => idx !== 1 || meal)
                  .map(([idx, label]) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={tab === idx}
                      className={tab === idx ? 'on' : ''}
                      onClick={() => go(idx)}
                    >
                      {label}
                    </button>
                  ))}
              </nav>
              <a
                className="manage-link guest-manage"
                href="/admin"
                title="厨房管理"
                aria-label="厨房管理"
              >
                <ChefHat size={15} />
                <span>厨房</span>
              </a>
            </div>
          </div>

          <div className="meal-meta-line">
            {meal ? (
              <>
                <i className={meal.opened ? 'live-dot' : 'live-dot closed'} />
                <span>
                  {meal.title} · {when(meal.starts)} · {partySize(meal.guests)}
                  {!meal.opened && ' · 已截止'}
                </span>
              </>
            ) : (
              <span>直接点菜，下单后可邀请朋友一起点</span>
            )}
          </div>

          {tab === 0 && (
            <button
              type="button"
              className="panda-bubble"
              onClick={rollQuote}
              aria-label={quote + '，换一句'}
            >
              <span className="bubble-text" key={quoteBump}>
                {quote || FALLBACK_QUOTES[0]}
              </span>
              <span className="bubble-swap">
                <RefreshCw size={12} />
                换一句
              </span>
            </button>
          )}
        </div>
      </header>

      <div
        className={'wrap restaurant' + (canOrder && tab !== 2 ? ' open' : '')}
      >
        <main className="guest">
          {error && <p role="alert">{error}</p>}

          {tab === 0 && (
            <DishBrowser
              categories={categories}
              dishes={dishes}
              counts={counts}
              filters={filters}
              renderAction={renderAction}
              setCurrent={setCurrent}
              selection={(id) => {
                const pick = selected(id)
                return pick
                  ? shortAnswers(pick) || '默认口味 · 可改'
                  : undefined
              }}
            />
          )}
          {tab === 1 && meal && (
            <section className="panel panel-tab">
              <div className="line">
                <h2>
                  大家想吃{' '}
                  {meal && (
                    <small>
                      {partySize(meal.guests)} · {total} 份点单 ·{' '}
                      {counts.length} 道菜
                    </small>
                  )}
                </h2>
              </div>
              <p className="muted">
                {meal.opened
                  ? '按点菜单统计，昵称和留言仅大厨可见。'
                  : '点菜已截止，以下是大家选过的菜。'}
              </p>
              <div className="rank-list">
                {counts.map((c, i) => {
                  const target = dish(c.id)
                  return (
                    <div className="rank-row" key={c.id}>
                      <strong className={'rank-num' + (i < 3 ? ' leader' : '')}>
                        {String(i + 1).padStart(2, '0')}
                      </strong>
                      <button
                        className="editline"
                        disabled={!target}
                        onClick={() => setCurrent(target)}
                      >
                        <span className="mini">
                          <Art {...target} />
                        </span>
                        <span className="rank-copy">
                          <b>{c.name}</b>
                          <small>
                            <Heart size={13} fill="currentColor" />
                            {c.count} 份点单
                          </small>
                        </span>
                      </button>
                      {target && renderAction(target, true)}
                    </div>
                  )
                })}
              </div>
              {!counts.length && (
                <div className="empty">
                  <CookingPot />
                  {meal?.opened ? '还没有人点菜，来选第一道吧' : '暂无点菜记录'}
                </div>
              )}
              <button type="button" className="soft" onClick={() => go(0)}>
                回菜单看看
              </button>
            </section>
          )}

          {tab === 2 && (
            <section className="panel-tab">
              <div className="line">
                <h2>我的点菜记录</h2>
              </div>
              <p className="muted">记录仅保存在此浏览器，换设备后无法查看。</p>
              {orders.map((r) => (
                <OrderView key={r.id} r={r}>
                  {r.invite && <InviteActions token={r.invite} />}
                </OrderView>
              ))}
              {!!orders.length && (
                <button
                  type="button"
                  className="clear-records"
                  onClick={() => {
                    if (
                      confirm(
                        '只清空本浏览器的记录，不取消已提交的订单。确定吗？',
                      )
                    ) {
                      save('bear-receipts', [])
                      setOrders([])
                    }
                  }}
                >
                  清空本机记录
                </button>
              )}
              {!orders.length && (
                <div className="empty panel">
                  <ClipboardList />
                  暂无本机记录
                  <button type="button" className="soft" onClick={() => go(0)}>
                    去看看菜单
                  </button>
                </div>
              )}
            </section>
          )}
        </main>

        {canOrder && tab !== 2 && (
          <aside className={'dock' + (cart.length ? ' filled' : '')}>
            {!current && !checkout && undo}
            <div className="side-cart">
              <h2>
                <ShoppingBag size={19} />
                我的点菜单 <small>{cart.length} 道</small>
              </h2>
              {!cart.length && (
                <div className="empty">
                  <span className="panda-frame lg">
                    <Panda wink />
                  </span>
                  <b>今天想吃点什么？</b>
                  <small>点一下菜品旁的加号就能加入</small>
                </div>
              )}
              {cart.map((x) => (
                <div key={x.id} className="row">
                  <button
                    className="editline"
                    onClick={() => setCurrent(dish(x.id))}
                    disabled={!dish(x.id)}
                  >
                    <span>
                      {dish(x.id)?.name || '已下架'}
                      <small>{shortAnswers(x) || '默认口味'}</small>
                    </span>
                  </button>
                  <button
                    className="icon"
                    aria-label={'移除' + dish(x.id)?.name}
                    onClick={() => remove(x.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            {!!cart.length && (
              <button className="basket" onClick={() => setCheckout(true)}>
                <ShoppingBag size={20} />
                <b key={cart.length} aria-live="polite">
                  已选 {cart.length} 道菜
                </b>
                <span className="spacer" />
                <span className="checkout-btn">
                  查看点菜单 <ArrowRight size={17} />
                </span>
              </button>
            )}
          </aside>
        )}
      </div>

      {current && (
        <Customize
          dish={current}
          item={selected(current.id)}
          enabled={canOrder}
          close={() => setCurrent(undefined)}
          done={(v) => {
            if (v) {
              setRemoved(undefined)
              update(
                selected(v.id)
                  ? cart.map((x) => (x.id === v.id ? v : x))
                  : [...cart, v],
              )
            } else remove(current.id)
            setCurrent(undefined)
          }}
        />
      )}

      {checkout && !current && (
        <Sheet title="我的点菜单" close={() => !busy && setCheckout(false)}>
          {undo}
          {!cart.length ? (
            <div className="empty">
              <ShoppingBag />
              还没选菜，先去看看吧
              <button
                type="button"
                className="soft"
                onClick={() => {
                  setCheckout(false)
                  go(0)
                }}
              >
                去选菜
              </button>
            </div>
          ) : (
            <>
              <div className="body">
                {cart.map((x) => (
                  <div className="row" key={x.id}>
                    <button
                      type="button"
                      className="editline"
                      disabled={busy || !dish(x.id)}
                      onClick={() => setCurrent(dish(x.id))}
                    >
                      <div className="mini">
                        <Art {...dish(x.id)} />
                      </div>
                      <div>
                        <b>{dish(x.id)?.name || '该菜已下架，请移除'}</b>
                        <small>{labels(x).join(' · ') || '默认口味'}</small>
                      </div>
                      {dish(x.id) && (
                        <span className="change-flavor">
                          <Pencil size={13} />
                          改口味
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="remove-item"
                      aria-label={'移除' + dish(x.id)?.name}
                      onClick={() => remove(x.id)}
                    >
                      移除
                    </button>
                  </div>
                ))}
                <label>
                  怎么称呼你？ <small>选填</small>
                  <input
                    placeholder="留空也能点菜"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  给大厨留言 <small>选填</small>
                  <textarea
                    placeholder="有什么忌口，或想夸夸熊猫大厨？"
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                {!meal && (
                  <p className="muted">
                    提交后会为你单独开一桌，时间和人数稍后再定。
                  </p>
                )}
                {problem && <p role="alert">{problem}</p>}
              </div>
              <footer>
                <button
                  type="button"
                  className="primary wide"
                  disabled={busy || !canOrder}
                  onClick={submit}
                >
                  {busy
                    ? '提交中…'
                    : canOrder
                      ? `提交给熊猫大厨（${cart.length} 道菜）`
                      : '已截止点菜'}
                </button>
              </footer>
            </>
          )}
        </Sheet>
      )}

      {success && (
        <Sheet title="点菜成功" close={() => setSuccess(undefined)}>
          <div className="empty">
            <span className="panda-frame lg">
              <Panda wink />
            </span>
            <h2>{meal ? '点菜单已送到厨房' : '已为你开好一桌'}</h2>
            <p>{success.title} · 发邀请链接给朋友，就能一起点菜。</p>
            <InviteActions token={success.token} />
            <button
              type="button"
              className="link"
              onClick={() => {
                setSuccess(undefined)
                go(2)
              }}
            >
              查看点菜记录
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}

function Customize({
  dish: d,
  item,
  close,
  done,
  enabled,
}: {
  dish: Dish
  item?: Pick
  close: () => void
  done: (p?: Pick) => void
  enabled: boolean
}) {
  const [answers, set] = useState(item?.answers || {})
  const incomplete = d.options.find(
    (o) => o.required && !answers[o.name]?.some((v) => v.trim()),
  )
  return (
    <Sheet
      title={d.name}
      close={close}
      dirty={JSON.stringify(answers) !== JSON.stringify(item?.answers || {})}
    >
      <div className="body">
        <div className="feature">
          <Art {...d} />
        </div>
        <p>{d.intro}</p>
        {!!d.ingredients.length && (
          <small>
            主要食材 · {d.ingredients.map((i) => i.name).join('、')}
          </small>
        )}
        {enabled && <DishOptions dish={d} answers={answers} set={set} />}
      </div>
      {enabled && (
        <footer>
          {item && (
            <button type="button" className="soft" onClick={() => done()}>
              移除
            </button>
          )}
          <button
            type="button"
            className="primary grow"
            disabled={!!incomplete}
            onClick={() => done({ id: d.id, answers })}
          >
            {incomplete
              ? (incomplete.kind === 'text' ? '请填写' : '请选择') +
                incomplete.name
              : item
                ? '保存修改'
                : '加入点菜单'}
          </button>
        </footer>
      )}
    </Sheet>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
