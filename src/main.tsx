import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  Check,
  ChefHat,
  ChevronRight,
  ClipboardList,
  Clock3,
  CookingPot,
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Users,
  Utensils,
  Carrot,
  Soup,
  Salad,
  Beef,
  IceCreamBowl,
  LayoutGrid,
  Wheat,
} from 'lucide-react'
import {
  api,
  when,
  Sheet,
  OrderView,
  type Dish,
  type Message,
  type GuestData,
  type Receipt,
} from './shared'
import { Bear, Art, Kitchen } from './Art'
import './style.css'

const Admin = lazy(() => import('./Admin'))
const invite = location.pathname.startsWith('/i/')
  ? location.pathname.slice(3)
  : ''
const tabs = [
  ['点菜', Utensils],
  ['大家想吃', Users],
  ['我的订单', ClipboardList],
] as const
const catIcons: Record<string, typeof Beef> = {
  荤菜: Beef,
  素菜: Carrot,
  凉菜: Salad,
  汤羹: Soup,
  主食: Wheat,
  甜品: IceCreamBowl,
}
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

function App() {
  const [tip, setTip] = useState('')
  const timer = useRef(0)
  function say(s: string) {
    setTip(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTip(''), 3000)
  }
  return (
    <>
      {location.pathname === '/admin' ? (
        <Suspense fallback={<p>正在打开厨房…</p>}>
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
function Menu({ say }: { say: Message }) {
  const [data, setData] = useState<GuestData>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0),
    [cat, setCat] = useState(0),
    [search, setSearch] = useState('')
  const [current, setCurrent] = useState<Dish>(),
    [checkout, setCheckout] = useState(false)
  const [cart, setCart] = useState<Pick[]>(() => load(key, []))
  const [orders, setOrders] = useState<Receipt[]>(() =>
    load('bear-receipts', []),
  )
  const [name, setName] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(''),
    [success, setSuccess] = useState(false)
  const [nonce, setNonce] = useState<string>(() =>
    load(key + ':proof', proof()),
  )
  async function refresh() {
    try {
      const result = await api<GuestData>(
        'menu?token=' + encodeURIComponent(invite),
      )
      setData(result)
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
  function update(next: Pick[]) {
    setCart(next)
    save(key, next)
    setProblem('')
    const nextNonce = proof()
    setNonce(nextNonce)
    save(key + ':proof', nextNonce)
  }
  function go(n: number) {
    setTab(n)
    refresh()
    window.scrollTo(0, 0)
  }
  if (!data)
    return (
      <div className="empty">
        <Bear />
        <h3>{error || '小馆开门中…'}</h3>
        {error && <a href="/">看看常驻菜单</a>}
      </div>
    )
  const { meal, counts, total, dishes, categories } = data
  const selected = (id: number) => cart.find((x) => x.id === id)
  const dish = (id: number) => dishes.find((x) => x.id === id)
  const visible = dishes.filter(
    (x) =>
      (!cat || x.category === cat) &&
      [x.name, x.intro, ...x.ingredients.map((v) => v.name)]
        .join(' ')
        .includes(search.trim()),
  )
  async function submit() {
    if (busy || !meal?.opened || !cart.length) return
    setBusy(true)
    setProblem('')
    try {
      save(key + ':proof', nonce)
      const result = await api<{ id: number }>('orders/' + meal.token, {
        items: cart,
        name,
        note,
        proof: nonce,
      })
      const next = [
        {
          id: result.id,
          meal: meal.title,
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
      setSuccess(true)
      refresh()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header className="top">
        <div className="wrap line">
          <button className="brand" onClick={() => go(0)}>
            <Bear />
            熊家小馆
          </button>
          <nav>
            {tabs.map(([t, I], i) => (
              <button
                key={t}
                className={i === tab ? 'on' : ''}
                onClick={() => go(i)}
              >
                <I />
                {t}
              </button>
            ))}
          </nav>
          <a className="manage-link" href="/admin">
            <ChefHat size={18} />
            厨房管理
          </a>
        </div>
      </header>
      <main className="wrap guest">
        <section className="hero">
          <Kitchen />
          <div className="intro">
            <div className="event">
              {meal ? (
                <>
                  <span className={meal.opened ? 'dot' : 'dot closed'} />
                  {meal.title} · {meal.opened ? '点菜中' : '已截止'}
                </>
              ) : (
                '熊家私房菜'
              )}
            </div>
            <h1>
              今天，想吃<span>什么</span>？
            </h1>
            {meal ? (
              <div className="date">
                <Clock3 />
                {when(meal.starts)}
                <i />
                <Users />
                {meal.guests} 人
              </div>
            ) : (
              <p>随便逛逛，拿到邀请链接就能点菜啦</p>
            )}
          </div>
        </section>
        {error && <p role="alert">{error}</p>}
        {tab === 0 && (
          <>
            <div className="filters">
              <div className="strip">
                {[{ id: 0, name: '全部' }, ...categories].map((c) => {
                  const Icon =
                    c.id === 0 ? LayoutGrid : catIcons[c.name] || CookingPot
                  return (
                    <button
                      key={c.id}
                      aria-pressed={cat === c.id}
                      onClick={() => setCat(c.id)}
                    >
                      <Icon />
                      {c.name}
                    </button>
                  )
                })}
              </div>
              <label className="search">
                <Search />
                <input
                  type="search"
                  placeholder="搜菜名或食材"
                  aria-label="搜菜名或食材"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
            <div className="line listtitle">
              <h2>
                {categories.find((c) => c.id === cat)?.name || '全部菜品'}{' '}
                <small>{visible.length} 道</small>
              </h2>
              {!!meal && (
                <button className="link" onClick={() => go(1)}>
                  <Users /> {total ? total + ' 份点菜单' : '看看大家点了啥'}
                  <ChevronRight />
                </button>
              )}
            </div>
            <div className="cards">
              {visible.map((d) => {
                const count = counts.find((x) => x.id === d.id)?.count
                return (
                  <button
                    className="card"
                    key={d.id}
                    onClick={() => setCurrent(d)}
                  >
                    <Art {...d} />
                    {d.featured && (
                      <span className="badge">
                        <Star size={13} fill="currentColor" />
                        招牌
                      </span>
                    )}
                    <div className="card-info">
                      <div>
                        <h3>{d.name}</h3>
                        <p>
                          {count ? (
                            <>
                              <Heart fill="currentColor" /> {count} 人想吃
                            </>
                          ) : (
                            d.intro || '今日家常菜'
                          )}
                        </p>
                      </div>
                      {meal?.opened ? (
                        <span
                          className={'add' + (selected(d.id) ? ' picked' : '')}
                        >
                          {selected(d.id) ? <Check /> : <Plus />}
                        </span>
                      ) : (
                        <ChevronRight />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
            {!visible.length && (
              <div className="empty">
                暂时没有找到菜品{' '}
                <button
                  className="link"
                  onClick={() => {
                    setCat(0)
                    setSearch('')
                  }}
                >
                  查看全部
                </button>
              </div>
            )}
          </>
        )}
        {tab === 1 && (
          <section className="panel panel-tab">
            <h2>
              大家想吃 <small>{total} 份点菜单</small>
            </h2>
            <p className="muted">
              只展示本次饭局已提交的菜品，昵称和留言仅厨师可见。
            </p>
            {counts.map((c, i) => (
              <button
                className="row"
                key={c.id}
                disabled={!dish(c.id)}
                onClick={() => setCurrent(dish(c.id))}
              >
                <strong className="rank">
                  {String(i + 1).padStart(2, '0')}
                </strong>
                <div className="mini">
                  <Art {...dish(c.id)} />
                </div>
                <b>{c.name}</b>
                <span className="spacer" />
                <Heart size={16} />
                {c.count} 人想吃
              </button>
            ))}
            {!counts.length && (
              <div className="empty">
                <CookingPot />
                还没有人点菜
              </div>
            )}
            <button className="soft" onClick={() => go(0)}>
              回菜单看看
            </button>
          </section>
        )}
        {tab === 2 && (
          <section className="panel-tab">
            <div className="line">
              <h2>我的订单</h2>
              {!!orders.length && (
                <button
                  className="link"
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
            </div>
            <p className="muted">记录仅保存在此浏览器，换设备后无法查看。</p>
            {orders.map((r) => (
              <OrderView key={r.id} r={r} />
            ))}
            {!orders.length && (
              <div className="empty">
                <ClipboardList />
                暂无本机记录
                <button className="soft" onClick={() => go(0)}>
                  去看看菜单
                </button>
              </div>
            )}
          </section>
        )}
      </main>
      {meal?.opened && tab !== 2 && (
        <div className="dock">
          <button className="basket" onClick={() => setCheckout(true)}>
            <span className="bag">
              <ShoppingBag />
              <b>{cart.length}</b>
            </span>
            <strong>
              {cart.length ? '已选 ' + cart.length + ' 道菜' : '还没选菜'}
            </strong>
            <span className="spacer" />
            <span className="checkout">
              选好了 <ArrowRight size={18} />
            </span>
          </button>
        </div>
      )}
      {current && (
        <Customize
          dish={current}
          item={selected(current.id)}
          enabled={!!meal?.opened}
          close={() => setCurrent(undefined)}
          done={(v) => {
            const next = cart.filter((x) => x.id !== current.id)
            if (v) next.push(v)
            update(next)
            setCurrent(undefined)
            if (!checkout) say(v ? '已加入本次点菜单' : '已移除')
          }}
        />
      )}
      {checkout && !current && (
        <Sheet title="我的点菜单" close={() => !busy && setCheckout(false)}>
          {!cart.length ? (
            <div className="empty">
              <ShoppingBag />
              还没选菜，先去看看吧
              <button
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
                      className="editline"
                      disabled={!dish(x.id)}
                      onClick={() => setCurrent(dish(x.id))}
                    >
                      <div className="mini">
                        <Art {...dish(x.id)} />
                      </div>
                      <div>
                        <b>{dish(x.id)?.name || '该菜已下架，请移除'}</b>
                        <small>{labels(x).join(' · ') || '默认口味'}</small>
                      </div>
                    </button>
                    <button
                      className="icon"
                      aria-label="移除"
                      onClick={() => update(cart.filter((a) => a.id !== x.id))}
                    >
                      <Minus />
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
                  给厨师留言 <small>选填</small>
                  <textarea
                    placeholder="有什么忌口，或想说的话？"
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                {problem && <p role="alert">{problem}</p>}
              </div>
              <footer>
                <button
                  className="primary wide"
                  disabled={busy || !meal?.opened}
                  onClick={submit}
                >
                  {busy
                    ? '提交中…'
                    : meal?.opened
                      ? '提交给厨师'
                      : '已截止点菜'}
                </button>
              </footer>
            </>
          )}
        </Sheet>
      )}
      {success && (
        <Sheet title="点菜成功" close={() => setSuccess(false)}>
          <div className="empty">
            <Bear wink />
            <h2>收到，等着开饭吧！</h2>
            <p>这份点菜单已经送到厨房。</p>
            <button
              className="primary"
              onClick={() => {
                setSuccess(false)
                go(2)
              }}
            >
              查看我的订单
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
function labels(item: Pick) {
  return Object.entries(item.answers)
    .filter(([, v]) => v.length)
    .map(([k, v]) => k + '：' + v.join('、'))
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
  const incomplete = d.options.some(
    (o) => o.required && !answers[o.name]?.some((v) => v.trim()),
  )
  return (
    <Sheet title={d.name} close={close}>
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
        {enabled &&
          d.options.map((o) => {
            const v = answers[o.name] || [],
              change = (a: string[]) => set({ ...answers, [o.name]: a })
            return (
              <div className="option" key={o.name}>
                <b>{o.name}</b>{' '}
                <small>
                  {o.kind === 'many' ? '多选' : o.kind === 'one' ? '单选' : ''}{' '}
                  {o.required ? '必填' : '选填'}
                </small>
                {o.kind === 'text' ? (
                  <input
                    placeholder="可以告诉厨师你的偏好"
                    maxLength={120}
                    value={v[0] || ''}
                    onChange={(e) =>
                      change(e.target.value ? [e.target.value] : [])
                    }
                  />
                ) : (
                  <div className="chips">
                    {o.values.map((a) => (
                      <button
                        key={a}
                        aria-pressed={v.includes(a)}
                        onClick={() =>
                          change(
                            v.includes(a)
                              ? v.filter((b) => b !== a)
                              : o.kind === 'one'
                                ? [a]
                                : [...v, a],
                          )
                        }
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
      </div>
      {enabled && (
        <footer>
          {item && (
            <button className="soft" onClick={() => done()}>
              移除
            </button>
          )}
          <button
            className="primary grow"
            disabled={incomplete}
            onClick={() => done({ id: d.id, answers })}
          >
            {incomplete ? '请先完成必填选项' : item ? '保存修改' : '加入点菜单'}
          </button>
        </footer>
      )}
    </Sheet>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
