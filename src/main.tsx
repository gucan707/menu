import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import {
  Check,
  ChefHat,
  ClipboardList,
  CookingPot,
  Flame,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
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
import { Panda, Art } from './Art'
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
function hasSpicyOption(d: Dish) {
  return d.options.some((o) => o.name.includes('辣'))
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

function Menu({ say }: { say: Message }) {
  const [data, setData] = useState<GuestData>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0)
  const [cat, setCat] = useState(0)
  const [search, setSearch] = useState('')
  const [current, setCurrent] = useState<Dish>()
  const [checkout, setCheckout] = useState(false)
  const [cart, setCart] = useState<Pick[]>(() => load(key, []))
  const [orders, setOrders] = useState<Receipt[]>(() =>
    load('bear-receipts', []),
  )
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [success, setSuccess] = useState(false)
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

  function quickToggle(d: Dish) {
    if (!data?.meal?.opened) {
      setCurrent(d)
      return
    }
    if (hasRequired(d)) {
      setCurrent(d)
      return
    }
    const exists = cart.find((x) => x.id === d.id)
    if (exists) {
      update(cart.filter((x) => x.id !== d.id))
      say(`已移出「${d.name}」`)
    } else {
      update([...cart, { id: d.id, answers: {} }])
      say(`已加入「${d.name}」，点卡片可加忌口`)
      rollQuote()
    }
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
  const featured = dishes.filter((d) => d.featured)
  const q = search.trim().toLowerCase()
  const visible = dishes.filter(
    (x) =>
      (!cat || x.category === cat) &&
      [x.name, x.intro, ...x.ingredients.map((v) => v.name)]
        .join(' ')
        .toLowerCase()
        .includes(q),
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
      rollQuote()
      refresh()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function renderAction(d: Dish) {
    const picked = selected(d.id)
    if (!meal?.opened) return null
    if (hasRequired(d)) {
      return (
        <button
          type="button"
          className={'btn-spec' + (picked ? ' picked' : '')}
          onClick={(e) => {
            e.stopPropagation()
            setCurrent(d)
          }}
        >
          {picked ? (
            <>
              <Check size={13} /> 已选
            </>
          ) : (
            '选口味'
          )}
        </button>
      )
    }
    return (
      <button
        type="button"
        className={'btn-add' + (picked ? ' picked' : '')}
        aria-label={(picked ? '移除' : '加入') + d.name}
        onClick={(e) => {
          e.stopPropagation()
          quickToggle(d)
        }}
      >
        {picked ? <Check size={15} /> : <Plus size={15} />}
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
                    [1, '热门'],
                    [2, '订单'],
                  ] as const
                ).map(([idx, label]) => (
                  <button
                    key={label}
                    type="button"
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
                  {meal.title} · {when(meal.starts)} · {meal.guests}人
                  {!meal.opened && ' · 已截止'}
                </span>
              </>
            ) : (
              <span>熊猫私房菜 · 拿到邀请链接就能点菜</span>
            )}
          </div>

          <button
            type="button"
            className="panda-bubble"
            onClick={rollQuote}
            aria-label="切换熊猫大厨随机语录"
          >
            <span className="bubble-text" key={quoteBump}>
              {quote || FALLBACK_QUOTES[0]}
            </span>
            <span className="bubble-swap">
              <RefreshCw size={12} />
              换一句
            </span>
          </button>
        </div>
      </header>

      <main className="wrap guest">
        {error && <p role="alert">{error}</p>}

        {tab === 0 && (
          <>
            {!cat && !q && featured.length > 0 && (
              <section className="featured-block">
                <div className="sec-head">
                  <h2>
                    <Star size={15} fill="currentColor" /> 主厨招牌推荐
                  </h2>
                  <span>横滑挑挑看</span>
                </div>
                <div className="featured-strip">
                  {featured.map((d) => {
                    const picked = selected(d.id)
                    const count = counts.find((x) => x.id === d.id)?.count || 0
                    return (
                      <div
                        className={'feat-card' + (picked ? ' picked' : '')}
                        key={d.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setCurrent(d)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setCurrent(d)
                          }
                        }}
                      >
                        <div className="feat-art">
                          <Art {...d} />
                          <span className="must-badge">
                            <Star size={10} fill="currentColor" /> 必点
                          </span>
                        </div>
                        <div className="feat-body">
                          <div className="feat-meta">
                            <b>{d.name}</b>
                            <small>
                              <Heart size={11} fill="currentColor" />{' '}
                              {count ? `${count}人想吃` : d.intro || '招牌拿手'}
                            </small>
                          </div>
                          {renderAction(d)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            <div className="filters">
              <div className="strip">
                {[{ id: 0, name: '全部' }, ...categories].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={cat === c.id}
                    onClick={() => setCat(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <label className="search">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="搜菜名或食材"
                  aria-label="搜菜名或食材"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>

            <div className="dish-list">
              {visible.map((d) => {
                const picked = selected(d.id)
                const count = counts.find((x) => x.id === d.id)?.count || 0
                const chosenText = picked ? shortAnswers(picked) : ''
                return (
                  <div
                    className={'dish-row' + (picked ? ' picked' : '')}
                    key={d.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setCurrent(d)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setCurrent(d)
                      }
                    }}
                  >
                    <div className="dish-thumb">
                      <Art {...d} />
                    </div>
                    <div className="dish-body">
                      <div className="dish-top">
                        <h3>{d.name}</h3>
                        {d.featured && (
                          <span className="tag-star">
                            <Star size={10} fill="currentColor" /> 招牌
                          </span>
                        )}
                        {hasSpicyOption(d) && (
                          <span className="tag-spicy">
                            <Flame size={10} fill="currentColor" /> 辣度可选
                          </span>
                        )}
                      </div>
                      <p className="dish-desc">{d.intro || '今日拿手家常菜'}</p>
                      <div className="dish-meta">
                        {count > 0 && (
                          <span className="meta-heart">
                            <Heart size={11} fill="currentColor" /> {count}人想吃
                          </span>
                        )}
                        {d.ingredients.length > 0 && (
                          <span className="meta-ings">
                            {d.ingredients
                              .slice(0, 3)
                              .map((i) => i.name)
                              .join('、')}
                          </span>
                        )}
                      </div>
                      {chosenText && (
                        <div className="chosen-pill">已选：{chosenText}</div>
                      )}
                    </div>
                    <div className="dish-action">{renderAction(d)}</div>
                  </div>
                )
              })}
            </div>

            {!visible.length && (
              <div className="empty panel">
                暂时没有找到菜品
                <button
                  type="button"
                  className="soft"
                  onClick={() => {
                    setCat(0)
                    setSearch('')
                  }}
                >
                  查看全部菜品
                </button>
              </div>
            )}
          </>
        )}

        {tab === 1 && (
          <section className="panel panel-tab">
            <div className="line">
              <h2>
                大家想吃 <small>{total} 份点菜单</small>
              </h2>
            </div>
            <p className="muted">
              只展示本次饭局已提交的热度汇总，昵称和留言仅主厨可见。右侧可一键跟单。
            </p>
            <div className="rank-list">
              {counts.map((c, i) => {
                const target = dish(c.id)
                const picked = !!selected(c.id)
                return (
                  <div className="rank-row" key={c.id}>
                    <strong className={'rank-num' + (i < 3 ? ' top' : '')}>
                      {String(i + 1).padStart(2, '0')}
                    </strong>
                    <div
                      className="mini"
                      onClick={() => target && setCurrent(target)}
                    >
                      <Art {...target} />
                    </div>
                    <div
                      className="rank-copy"
                      onClick={() => target && setCurrent(target)}
                    >
                      <b>{c.name}</b>
                      <small>
                        <Heart size={11} fill="currentColor" /> {c.count} 人想吃
                      </small>
                    </div>
                    {meal?.opened && target && (
                      <button
                        type="button"
                        className={'btn-spec' + (picked ? ' picked' : '')}
                        onClick={() => quickToggle(target)}
                      >
                        {picked ? (
                          <>
                            <Check size={12} /> 已跟
                          </>
                        ) : (
                          '+ 我也要'
                        )}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            {!counts.length && (
              <div className="empty">
                <CookingPot />
                还没有人点菜，快来抢个沙发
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
              <h2>我的本机订单</h2>
              {!!orders.length && (
                <button
                  type="button"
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

      {meal?.opened && tab !== 2 && (
        <div className="dock">
          <div className="basket">
            <button
              type="button"
              className="basket-left"
              onClick={() => setCheckout(true)}
            >
              <span className="bag-badge">{cart.length}</span>
              <span className="basket-copy">
                <b>
                  {cart.length
                    ? `点菜单已有 ${cart.length} 道`
                    : '还没选菜呀'}
                </b>
                <small>熊猫大厨等你下单</small>
              </span>
            </button>
            <button
              type="button"
              className="checkout-btn"
              disabled={!cart.length}
              onClick={() => setCheckout(true)}
            >
              去提交
            </button>
          </div>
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
            if (!checkout) {
              say(v ? `已加入「${current.name}」` : `已移出「${current.name}」`)
              if (v) rollQuote()
            }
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
                      type="button"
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
                  给大厨留言 <small>选填</small>
                  <textarea
                    placeholder="有什么忌口，或想夸夸熊猫大厨？"
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                {problem && <p role="alert">{problem}</p>}
              </div>
              <footer>
                <button
                  type="button"
                  className="primary wide"
                  disabled={busy || !meal?.opened}
                  onClick={submit}
                >
                  {busy
                    ? '提交中…'
                    : meal?.opened
                      ? `提交给熊猫大厨（${cart.length} 道菜）`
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
            <span className="panda-frame lg">
              <Panda wink />
            </span>
            <h2>收到，等着开饭吧！</h2>
            <p>这份点菜单已经送到熊猫大酒楼厨房。</p>
            <button
              type="button"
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
            const v = answers[o.name] || []
            const change = (a: string[]) => set({ ...answers, [o.name]: a })
            return (
              <div className="option" key={o.name}>
                <b>{o.name}</b>{' '}
                <small>
                  {o.kind === 'many' ? '多选' : o.kind === 'one' ? '单选' : ''}{' '}
                  {o.required ? '必填' : '选填'}
                </small>
                {o.kind === 'text' ? (
                  <input
                    placeholder="可以告诉大厨你的偏好"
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
                        type="button"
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
            <button type="button" className="soft" onClick={() => done()}>
              移除
            </button>
          )}
          <button
            type="button"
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
