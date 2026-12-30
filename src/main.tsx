import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import {
  Check,
  ChefHat,
  ReceiptText,
  ConciergeBell,
  Link2,
  CookingPot,
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  Search,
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
} from './shared'
import { Panda, Art } from './Art'
import { DishBrowser, DishOptions, useDishFilters } from './DishBrowser'
import {
  guestCart,
  labels,
  loadReceipts,
  saveReceipts,
  withReceipt,
  type Pick,
} from './guestOrders'
import './style.css'
import './catalog.css'
import { SkinPicker, SkinProvider, useSkin } from './Skin'
import './skins.css'

const Admin = lazy(() => import('./Admin'))
const invite = location.pathname.startsWith('/i/')
  ? location.pathname.slice(3)
  : ''
const FALLBACK_QUOTES = [
  '本店荣获我家客厅米其林零星推荐',
  '欢迎光临熊猫大酒楼，本店免单，但洗碗名额有限，先到先得',
  '本店所有菜品均采用大概、好像、差不多精准调味法',
]

const cartStore = guestCart(invite)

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

function App() {
  const [tip, setTip] = useState('')
  const timer = useRef(0)
  function say(s: string) {
    setTip(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTip(''), 2800)
  }
  return (
    <SkinProvider say={say}>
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
    </SkinProvider>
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

function OrderEmpty({
  history = false,
  onBrowse,
}: {
  history?: boolean
  onBrowse?: () => void
}) {
  const Icon = history ? ReceiptText : ConciergeBell
  return (
    <div className="order-empty">
      <div className="order-mark" aria-hidden="true">
        <Icon size={28} strokeWidth={1.25} />
      </div>
      <h3>{history ? '还没有点菜记录' : '今天想吃点什么？'}</h3>
      <p>
        {history
          ? '下单后，记录会保存在这个浏览器里。'
          : '点菜名挑口味，点加号直接选菜。'}
      </p>
      {onBrowse && (
        <button type="button" onClick={onBrowse}>
          {history ? '看看菜单' : '去选菜'}{' '}
          <ArrowRight size={14} strokeWidth={1.5} />
        </button>
      )}
    </div>
  )
}

function initialMenu(): GuestData | undefined {
  const raw = document.getElementById('menu-data')?.textContent
  if (!raw) return
  try {
    const data: GuestData = JSON.parse(raw)
    if (
      Array.isArray(data.categories) &&
      Array.isArray(data.dishes) &&
      Array.isArray(data.counts) &&
      Array.isArray(data.quotes) &&
      (invite ? data.meal?.token === invite : data.meal === null)
    ) return data
  } catch {
    // Older or incomplete HTML can still load via the live API.
  }
}

function Menu({ say }: { say: Message }) {
  const [data, setData] = useState(initialMenu)
  const skipFirstFetch = useRef(!!data)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0)
  const header = useRef<HTMLElement>(null)
  const restaurant = useRef<HTMLDivElement>(null)
  const ready = !!data
  useEffect(() => {
    const bar = header.current
    if (!bar) return
    const observer = new ResizeObserver(() => {
      restaurant.current?.style.setProperty('--head', bar.offsetHeight + 'px')
    })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [ready])
  const filters = useDishFilters()
  const { setCat, setSearch } = filters
  const [current, setCurrent] = useState<Dish>()
  const [checkout, setCheckout] = useState(false)
  const [draft, setDraft] = useState(cartStore.read)
  const cart = draft.items
  const [removed, setRemoved] = useState<{ pick: Pick; index: number }>()
  const cartTimer = useRef(0)
  useEffect(() => () => clearTimeout(cartTimer.current), [])
  const [orders, setOrders] = useState(loadReceipts)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [success, setSuccess] = useState<{ title: string; token: string }>()
  const skin = useSkin()
  const compact = skin !== 'classic'
  const [showQuote, setShowQuote] = useState(false)
  const [quote, setQuote] = useState(() =>
    data ? pickRandomQuote(data.quotes?.length ? data.quotes : FALLBACK_QUOTES) : '',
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
      setError(
        e instanceof TypeError
          ? '暂时无法连接菜单，请检查网络后重试。'
          : (e as Error).message,
      )
    }
  }

  useEffect(() => {
    if (tab === 2) return
    if (!skipFirstFetch.current) refresh()
    skipFirstFetch.current = false
    const poll = window.setInterval(() => {
      if (!document.hidden) refresh()
    }, 30000)
    return () => clearInterval(poll)
  }, [tab])

  function rollQuote() {
    const pool = data?.quotes?.length ? data.quotes : FALLBACK_QUOTES
    setQuote((prev) => pickRandomQuote(pool, prev))
  }

  function updateCart(next: Pick[]) {
    setDraft(cartStore.replace(next))
    setProblem('')
  }

  const canOrder = invite ? !!data?.meal?.opened : !!data
  function add(d: Dish) {
    if (!canOrder || hasRequired(d) || cart.some((x) => x.id === d.id))
      return setCurrent(d)
    setRemoved(undefined)
    updateCart([...cart, { id: d.id, answers: {} }])
  }
  function remove(id: number) {
    const index = cart.findIndex((x) => x.id === id)
    if (index < 0) return
    setRemoved({ pick: cart[index], index })
    clearTimeout(cartTimer.current)
    cartTimer.current = window.setTimeout(() => setRemoved(undefined), 6500)
    updateCart(cart.filter((x) => x.id !== id))
  }
  function go(n: number) {
    setTab(n)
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
          updateCart(next)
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
      const order = { ...draft, name, note }
      const result = await cartStore.submit(api, meal, order)
      const next = withReceipt(orders, result, order, dishes)
      setOrders(next)
      if (!saveReceipts(next)) say('已提交，浏览器不允许保存本机记录')
      updateCart([])
      setName('')
      setNote('')
      setCheckout(false)
      setSuccess(result)
      setRemoved(undefined)
      setSearch('')
      setCat(0)
      filters.setFacet({ kind: 'all' })
      filters.setSearching(false)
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
          : '加入'
    return (
      <button
        type="button"
        className={'quick' + (picked ? ' picked' : '') + (label ? ' spec' : '')}
        aria-label={
          picked
            ? '修改' + d.name + '口味'
            : label === '加入'
              ? '加入' + d.name
              : d.name + '，' + label
        }
        onClick={() => add(d)}
      >
        {picked ? <Check size={13} /> : <Plus size={13} />}
        <span>{label}</span>
      </button>
    )
  }

  return (
    <>
      <header className="menu-header" ref={header}>
        <div className="masthead">
          {compact && (
            <button
              className="quote-mark"
              aria-label="大厨语录"
              onClick={() => setShowQuote(true)}
            >
              <span className="panda-frame">
                <Panda />
              </span>
            </button>
          )}
          <button
            className="wordmark"
            aria-label="熊猫大酒楼，返回全部菜品"
            onClick={() => {
              go(0)
              setCat(0)
              filters.setFacet({ kind: 'all' })
              setSearch('')
              filters.setSearching(false)
            }}
          >
            {!compact && (
              <span className="panda-frame">
                <Panda />
              </span>
            )}
            熊猫大酒楼
            {compact && meal && (
              <small>
                {meal.title} · {meal.opened ? partySize(meal.guests) : '已截止'}
              </small>
            )}
          </button>
          <nav aria-label="主导航">
            {tab !== 0 ? (
              <button onClick={() => go(0)}>菜单</button>
            ) : (
              skin !== 'pop' && (
                <button
                  aria-label="搜索菜品"
                  aria-expanded={filters.searching}
                  onClick={() => {
                    if (filters.searching) setSearch('')
                    filters.setSearching(!filters.searching)
                    window.scrollTo(0, 0)
                  }}
                >
                  <Search size={17} />
                </button>
              )
            )}
            {meal && (
              <button
                className="table-tab"
                aria-label="大家想吃"
                aria-pressed={tab === 1}
                onClick={() => go(1)}
              >
                {compact ? (
                  <>{total > 0 && <span>{total}</span>}同桌</>
                ) : (
                  '大家想吃'
                )}
              </button>
            )}
            <button
              aria-label="订单"
              title="订单"
              aria-pressed={tab === 2}
              onClick={() => go(2)}
            >
              {compact ? <ReceiptText size={17} /> : '订单'}
            </button>
            <SkinPicker />
            <a href="/admin" title="厨房管理" aria-label="厨房管理">
              <ChefHat size={18} />
              <span>厨房</span>
            </a>
          </nav>
        </div>
        {meal && (!compact || tab !== 0) && (
          <div className="menu-info">
            <span>
              <i className={meal.opened ? 'live-dot' : 'live-dot closed'} />
              {meal.title} · {when(meal.starts)} · {partySize(meal.guests)}
              {!meal.opened && ' · 已截止'}
            </span>
            <button onClick={() => go(1)}>{total} 份点单</button>
          </div>
        )}
        {!compact && tab === 0 && (
          <div className="menu-info menu-quote">
            <span>{quote || FALLBACK_QUOTES[0]}</span>
            <button onClick={rollQuote}>换一句</button>
          </div>
        )}
      </header>
      {showQuote && (
        <Sheet title="大厨语录" close={() => setShowQuote(false)}>
          <div className="body quote-sheet">
            <span className="panda-frame">
              <Panda wink />
            </span>
            <p aria-live="polite">{quote}</p>
            <button className="soft" onClick={rollQuote}>
              换一句
            </button>
          </div>
        </Sheet>
      )}

      <div
        ref={restaurant}
        className={'wrap restaurant' + (canOrder && tab !== 2 ? ' open' : '')}
      >
        <main className="guest">
          {tab !== 2 && error && (
            <p role="alert">
              {error}{' '}
              <button className="link" onClick={refresh}>
                重新加载
              </button>
            </p>
          )}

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
                  <small>
                    {partySize(meal.guests)} · {total} 份点单 · {counts.length}{' '}
                    道菜
                  </small>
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
                          <small>{c.count} 份点单</small>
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
                  {meal.opened ? '还没有人点菜，来选第一道吧' : '暂无点菜记录'}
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
              {!!orders.length && (
                <p className="muted">
                  记录仅保存在此浏览器，换设备后无法查看。
                </p>
              )}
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
                      saveReceipts([])
                      setOrders([])
                    }
                  }}
                >
                  清空本机记录
                </button>
              )}
              {!orders.length && <OrderEmpty history onBrowse={() => go(0)} />}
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
              {!cart.length && <OrderEmpty />}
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
            <button className="basket" onClick={() => setCheckout(true)}>
              <b key={cart.length} aria-live="polite">
                {compact ? (
                  <>
                    已选 <em>{String(cart.length).padStart(2, '0')}</em> 道
                    <i aria-hidden="true" />
                  </>
                ) : !cart.length && !meal ? (
                  '下单后可邀请朋友一起点'
                ) : (
                  `已选 ${cart.length} 道菜`
                )}
              </b>
              <span className="spacer" />
              <span className="checkout-btn">
                {skin === 'draft'
                  ? '核对菜单'
                  : skin === 'pop'
                    ? '查看菜单'
                    : '查看点菜单'}{' '}
                <ArrowRight size={15} />
              </span>
            </button>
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
              updateCart(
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
            <OrderEmpty
              onBrowse={() => {
                setCheckout(false)
                go(0)
              }}
            />
          ) : (
            <>
              <div className="body checkout-body">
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
                    placeholder="你的昵称"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  给大厨留言 <small>选填</small>
                  <textarea
                    rows={2}
                    placeholder="有什么忌口或偏好，告诉大厨吧"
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
      thumbnail={<Art {...d} />}
      subtitle={d.intro}
      close={close}
      dirty={JSON.stringify(answers) !== JSON.stringify(item?.answers || {})}
    >
      <div className="body customize-body">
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
