import { published } from './endpoints'
import { createRoot } from 'react-dom/client'
import {
  memo,
  useCallback,
  lazy,
  Suspense,
  useEffect,
  useState,
  useRef,
} from 'react'
import {
  BookOpen,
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
  Users,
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
} from './shared'
import { Panda, Art } from './Art'
import { Progress, PageStatus } from './Feedback'
import { DishBrowser, DishOptions, useDishFilters } from './DishBrowser'
import {
  guestCart,
  labels,
  loadReceipts,
  saveReceipts,
  withReceipt,
  type Pick,
} from './guestOrders'
import { useMenuSurprises } from './surprises/useMenuSurprises'
import { useGuestMenu } from './useGuestMenu'
import './style.css'
import './catalog.css'
import { ThemeAvatar, SkinProvider, useSkin } from './Skin'
import './skins.css'

const GuestCatalog = memo(DishBrowser)
const Admin = lazy(() =>
  import('./Admin').catch(() => ({
    default: () => (
      <PageStatus
        label="正在打开厨房"
        error="厨房页面加载失败，请检查网络后重试。"
        home
      />
    ),
  })),
)
const invite = location.pathname.startsWith('/i/')
  ? location.pathname.slice(3)
  : ''
const cartStore = guestCart(invite)

function hasRequired(d: Dish) {
  return d.options.some((o) => o.required)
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
      {history && <p>记录只保存在这个浏览器里。</p>}
      {onBrowse && (
        <button type="button" onClick={onBrowse}>
          {history ? '看看菜单' : '去选菜'}{' '}
          <ArrowRight size={14} strokeWidth={1.5} />
        </button>
      )}
    </div>
  )
}

// Keep native link navigation, including opening the kitchen in another tab.
function KitchenLink() {
  const [opening, setOpening] = useState(false)
  useEffect(() => {
    if (!opening) return
    const reset = () => setOpening(false)
    const timer = window.setTimeout(reset, 15000)
    window.addEventListener('pageshow', reset)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pageshow', reset)
    }
  }, [opening])
  return (
    <a
      href="/admin"
      title="厨房管理"
      aria-label={opening ? '正在打开厨房' : '厨房管理'}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)
          setOpening(true)
      }}
    >
      {opening ? <Progress /> : <ChefHat size={18} />}
      <span>厨房</span>
    </a>
  )
}

function SelectionCount({
  count,
  skin,
}: {
  count: number
  skin: ReturnType<typeof useSkin>
}) {
  if (skin === 'classic') return <>已选 {count} 道菜</>
  const step = skin === 'draft' ? 1 : 2
  const ticks = skin === 'draft' ? 8 : 14
  const filled = Math.min(ticks, count * step)
  return (
    <>
      <span>
        已选 <em>{String(count).padStart(2, '0')}</em> 道
      </span>
      <span className="count-ticks" aria-hidden="true">
        {Array.from({ length: ticks }, (_, i) => (
          <i
            key={i}
            className={
              i >= filled ? undefined : i >= filled - step ? 'tip' : 'lit'
            }
          />
        ))}
      </span>
    </>
  )
}

function Menu({ say }: { say: Message }) {
  const [tab, setTab] = useState(0)
  const { data, error, refresh, refreshing, quote, rollQuote } = useGuestMenu(
    invite,
    tab,
  )
  useEffect(() => {
    if (published) {
      // A shared homepage response must never carry a visitor cookie.
      void api('visit', {}).catch(() => {})
    }
  }, [])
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
  const tossed = useMenuSurprises(
    ready &&
      tab === 0 &&
      !current &&
      !checkout &&
      !success &&
      !(skin === 'classic' && filters.searching) &&
      !error,
    skin,
  )
  // Keep the catalogue stable while typing in the checkout form.
  const updateCart = useCallback((next: Pick[]) => {
    setDraft(cartStore.replace(next))
    setProblem('')
  }, [])
  const selection = useCallback(
    (id: number) => {
      const pick = cart.find((item) => item.id === id)
      return pick ? shortAnswers(pick) || '默认口味 · 可改' : undefined
    },
    [cart],
  )
  const canOrder = invite ? !!data?.meal?.opened : !!data
  const renderAction = useCallback(
    (d: Dish, follow = false) => {
      if (!canOrder) return null
      const picked = cart.some((item) => item.id === d.id)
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
          className={
            'quick' + (picked ? ' picked' : '') + (label ? ' spec' : '')
          }
          aria-label={
            picked
              ? '修改' + d.name + '口味'
              : label === '加入'
                ? '加入' + d.name
                : d.name + '，' + label
          }
          onClick={() => {
            if (picked || hasRequired(d)) return setCurrent(d)
            setRemoved(undefined)
            updateCart([...cart, { id: d.id, answers: {} }])
          }}
        >
          {picked ? <Check size={13} /> : <Plus size={13} />}
          <span>{label}</span>
        </button>
      )
    },
    [canOrder, cart, updateCart],
  )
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
      <PageStatus
        label="正在加载菜单"
        error={refreshing ? '' : error}
        retry={refresh}
        home={!!invite}
      />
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

  const mealInfo =
    meal &&
    [
      meal.title,
      meal.starts && when(meal.starts),
      meal.guests ? partySize(meal.guests) : '',
      !meal.opened && '已截止',
    ]
      .filter(Boolean)
      .join(' · ')
  return (
    <>
      <header className="menu-header" ref={header}>
        <div className="masthead">
          <ThemeAvatar />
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
            熊猫大酒楼
          </button>
          <nav aria-label="主导航">
            {tab !== 0 ? (
              <button aria-label="菜单" title="菜单" onClick={() => go(0)}>
                <BookOpen size={17} />
              </button>
            ) : (
              skin === 'classic' && (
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
                aria-description={`${total} 份点单`}
                title={`大家想吃 · ${total} 份点单`}
                aria-pressed={tab === 1}
                onClick={() => go(1)}
              >
                <Users size={18} />
                {total > 0 && (
                  <span aria-hidden="true">{total > 99 ? '99+' : total}</span>
                )}
              </button>
            )}
            <button
              aria-label="订单"
              title="订单"
              aria-pressed={tab === 2}
              onClick={() => go(2)}
            >
              <ReceiptText size={17} />
            </button>
            <KitchenLink />
          </nav>
        </div>
        {tab === 0 && (
          <div className="menu-info menu-quote">
            <span aria-live="polite">{quote}</span>
            <button onClick={rollQuote}>换一句</button>
          </div>
        )}
      </header>
      {meal && (
        <div className="menu-info meal-info">
          <i className={meal.opened ? 'live-dot' : 'live-dot closed'} />
          <span>{mealInfo}</span>
        </div>
      )}

      <div
        ref={restaurant}
        className={'wrap restaurant' + (canOrder && tab !== 2 ? ' open' : '')}
      >
        <main className="guest">
          {tab !== 2 && error && (
            <p role="alert">
              {error}{' '}
              <button className="link" disabled={refreshing} onClick={refresh}>
                {refreshing ? <Progress>加载中</Progress> : '重新加载'}
              </button>
            </p>
          )}

          {tab === 0 && (
            <GuestCatalog
              tossed={tossed}
              categories={categories}
              dishes={dishes}
              counts={counts}
              filters={filters}
              renderAction={renderAction}
              setCurrent={setCurrent}
              selection={selection}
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
                          <Art {...target} preview={240} />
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
              <b aria-live="polite">
                <SelectionCount count={cart.length} skin={skin} />
              </b>
              <span className="spacer" />
              <span className="checkout-btn">
                {skin === 'draft' && (
                  <svg
                    className="review-target"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="5.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.15"
                    />
                    <path d="M9 2v14M2 9h14" stroke="currentColor" />
                    <circle cx="9" cy="9" r="1.7" fill="#d93b32" />
                  </svg>
                )}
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
        <Sheet title="我的点菜单" busy={busy} close={() => setCheckout(false)}>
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
                        <Art {...dish(x.id)} preview={240} />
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
                    disabled={busy}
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
                    disabled={busy}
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
                  {busy ? (
                    <Progress>正在提交点菜单</Progress>
                  ) : canOrder ? (
                    `提交给熊猫大厨（${cart.length} 道菜）`
                  ) : (
                    '已截止点菜'
                  )}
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
      thumbnail={<Art {...d} preview={240} />}
      fullImage={<Art {...d} />}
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
