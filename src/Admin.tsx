import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  MoreHorizontal,
  ChevronRight,
  Link2,
  LogOut,
  Pencil,
  Plus,
  Trash,
  Upload,
  X,
} from 'lucide-react'
import {
  api,
  copy,
  when,
  partySize,
  Sheet,
  OrderView,
  type Dashboard,
  type Dish,
  type Option,
  type Message,
  type Meal,
} from './shared'
import { Panda, Art } from './Art'
import { IngredientPicker, Pantry, ExportButton } from './Ingredients'
import { ShoppingList } from './ShoppingList'
import { inSmallUnits, smallUnit } from './units'
import { QuotesPanel } from './Quotes'
import { Categories } from './DishBrowser'
import { mealInfo } from './mealPreferences'
import { ChefMenu, choices, FinalDishes, MealNotes } from './ChefMenu'

type Action = (url: string, data?: unknown, del?: boolean) => Promise<void>
const sections = ['饭局', '菜品', '分类', '采购', '食材', '语录', '更多']
const presets: Option[] = [
  {
    name: '辣度',
    kind: 'one',
    values: ['不辣', '微辣', '中辣', '特辣'],
    required: true,
  },
  {
    name: '忌口',
    kind: 'many',
    values: ['不要葱', '不要蒜', '不要香菜', '少油', '少盐'],
    required: false,
  },
  { name: '加量', kind: 'one', values: ['正常', '加量'], required: false },
  {
    name: '加配菜',
    kind: 'many',
    values: ['加青菜', '加土豆', '加豆腐'],
    required: false,
  },
  { name: '备注', kind: 'text', values: [], required: false },
  { name: '', kind: 'one', values: [], required: false },
]

export default function Admin({ say }: { say: Message }) {
  const [pendingOnly, filterShopping] = useState(false)
  const [dishCategory, chooseCategory] = useState(0)
  const [manageDish, more] = useState<Dish>()
  const [session, setSession] = useState<{ admin: boolean; demo: boolean }>()
  const [dash, setDash] = useState<Dashboard>()
  const [tab, setTab] = useState(0),
    [active, select] = useState(0)
  const [pass, setPass] = useState(''),
    [error, fail] = useState(''),
    [busy, setBusy] = useState(false)
  const [edit, setEdit] = useState<Dish>(),
    [party, setParty] = useState<Meal>()
  const [category, setCat] = useState({ id: 0, name: '' }),
    [plan, setPlan] = useState(false)
  const get = async () => {
    const d = await api<Dashboard>('admin/data')
    // Normalize editable recipes without rewriting saved meal snapshots.
    for (const dish of d.dishes)
      dish.ingredients = dish.ingredients.map(inSmallUnits)
    for (const item of d.ingredients) item.unit = smallUnit(item.unit)
    setDash(d)
    if (d.meals.length) select((id) => id || d.meals[0].id)
    return d
  }
  async function init() {
    try {
      const s = await api<{ admin: boolean; demo: boolean }>('session')
      setSession(s)
      if (s.admin) await get()
    } catch (e) {
      fail((e as Error).message)
    }
  }
  useEffect(() => {
    init()
  }, [])
  async function login() {
    fail('')
    try {
      await api('login', { password: pass })
      setPass('')
      await init()
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const m = dash?.meals.find((m) => m.id === active) || dash?.meals[0]
  function close() {
    if (!busy) {
      fail('')
      setEdit(undefined)
      setParty(undefined)
      setPlan(false)
    }
  }
  const act: Action = async (url, data, del) => {
    if (busy) return
    setBusy(true)
    fail('')
    try {
      const result = await api<{ id?: number }>(
        'admin/' + url,
        data,
        del ? 'DELETE' : 'POST',
      )
      await get()
      if (url.startsWith('meals/') && result.id) select(result.id)
      if (url.startsWith('categories/')) setCat({ id: 0, name: '' })
      if (url.startsWith('plan/')) {
        setTab(3)
        filterShopping(false)
      }
      more(undefined)
      setEdit(undefined)
      setParty(undefined)
      setPlan(false)
      if (!url.startsWith('shopping/'))
        say(
          del
            ? '已删除'
            : url.startsWith('plan/')
              ? '已更新采购清单'
              : '保存成功',
        )
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const title = () => (
    <header className="top">
      <div className="wrap line">
        <a href="/" className="brand">
          <span className="panda-frame">
            <Panda />
          </span>
          熊猫大酒楼 · 厨房
        </a>
        <a className="manage-link" href="/">
          <ArrowLeft size={16} />
          回菜单
        </a>
      </div>
    </header>
  )
  if (!session?.admin || !dash)
    return (
      <>
        {title()}
        <main className="wrap admin">
          <form
            className="login panel"
            onSubmit={(e) => {
              e.preventDefault()
              login()
            }}
          >
            <span className="panda-frame lg">
              <Panda />
            </span>
            <h2>熊猫大酒楼 · 厨房</h2>
            {session?.demo ? (
              <p>本地体验模式，无需密码。</p>
            ) : (
              <label>
                管理密码
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                />
              </label>
            )}
            <p role="alert">{error}</p>
            <button className="primary wide" disabled={!session}>
              进入厨房
            </button>
          </form>
        </main>
      </>
    )
  const invite = m ? location.origin + '/i/' + m.token : ''
  const selectedCategory = dash.categories.some((c) => c.id === dishCategory)
    ? dishCategory
    : 0
  const shownDishes = dash.dishes.filter(
    (d) => !selectedCategory || d.category === selectedCategory,
  )
  const categoryCounts = new Map([[0, dash.dishes.length]])
  for (const d of dash.dishes)
    categoryCounts.set(d.category, (categoryCounts.get(d.category) || 0) + 1)
  async function openChef() {
    if (busy || !m) return
    setBusy(true)
    fail('')
    try {
      await get()
      select(m.id)
      say('')
      setPlan(true)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  if (plan && m)
    return (
      <ChefMenu
        key={m.id}
        party={m}
        dash={dash}
        close={close}
        save={act}
        error={error}
        busy={busy}
        reload={async () => {
          fail('')
          try {
            await get()
            return true
          } catch (e) {
            fail((e as Error).message)
            return false
          }
        }}
      />
    )
  const requests = m ? choices(m) : []
  const preferences = m ? mealInfo(m, dash.dishes) : undefined
  return (
    <>
      {title()}
      <main className="wrap admin">
        <nav className="kitchen-nav" aria-label="厨房导航">
          {[0, 1, 3, 4, 6].map((i) => (
            <button
              key={i}
              aria-pressed={
                tab === i || (tab === 2 && i === 1) || (tab === 5 && i === 6)
              }
              onClick={() => {
                setTab(i)
                fail('')
              }}
            >
              {sections[i]}
            </button>
          ))}
        </nav>
        {(tab === 1 || tab === 2) && (
          <div className="subtabs">
            <button aria-pressed={tab === 1} onClick={() => setTab(1)}>
              菜品列表
            </button>
            <button aria-pressed={tab === 2} onClick={() => setTab(2)}>
              分类管理
            </button>
          </div>
        )}
        {tab === 6 && (
          <div className="panel settings">
            <button className="link" onClick={() => setTab(5)}>
              <Pencil />
              大厨语录
            </button>
            <div className="tools">
              <ExportButton />
              <button
                className="link"
                onClick={async () => {
                  await api('admin/logout', {})
                  location.reload()
                }}
              >
                <LogOut />
                退出
              </button>
            </div>
          </div>
        )}
        {tab === 5 && (
          <button className="link" onClick={() => setTab(6)}>
            <ArrowLeft />
            返回更多
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        {(tab === 0 || tab === 3) && (
          <>
            <div className="line meal-select">
              <select
                aria-label="选择饭局"
                value={m?.id || 0}
                onChange={(e) => {
                  select(Number(e.target.value))
                  filterShopping(false)
                }}
              >
                {dash.meals.map((x) => (
                  <option key={x.id} value={x.id}>
                    #{x.id} · {x.title} · {x.orders.length} 单
                    {x.starts && ' · ' + x.starts.slice(0, 10)}
                  </option>
                ))}
              </select>
              {(tab === 0 || !m) && (
                <button
                  className={m ? 'soft' : 'primary'}
                  onClick={() =>
                    setParty({
                      id: 0,
                      token: '',
                      title: '',
                      guests: 4,
                      starts: '',
                      opened: true,
                    })
                  }
                >
                  <Plus />
                  新建饭局
                </button>
              )}
            </div>
            {!m && (
              <div className="empty">
                客人从首页下单后会自动开桌，也可以先新建饭局。
              </div>
            )}
          </>
        )}
        {tab === 0 && m && (
          <>
            <div className="panel meal-card">
              <div className="line">
                <h2>{m.title}</h2>
                <button className="link" onClick={() => setParty(m)}>
                  <Pencil />
                  编辑
                </button>
              </div>
              <p>
                {when(m.starts)} · {partySize(m.guests)} ·{' '}
                {m.opened ? '点菜中' : '已截止'}
              </p>
              <div className="chips">
                <button
                  className={m.orders.length || !m.opened ? 'soft' : 'primary'}
                  onClick={() => copy(invite, say)}
                >
                  <Link2 />
                  {m.opened ? '复制邀请链接' : '复制菜单链接'}
                </button>
                <a href={invite} className="soft">
                  查看菜单
                </a>
                <button
                  className="soft"
                  disabled={busy}
                  onClick={() =>
                    act('meals/' + m.id, { ...m, opened: !m.opened })
                  }
                >
                  {m.opened ? '截止点菜' : '重新开放'}
                </button>
              </div>
            </div>
            <div className="panel meal-card">
              <div className="line">
                <h2>大家想吃</h2>
                <button className="primary" disabled={busy} onClick={openChef}>
                  <Plus size={16} />
                  大厨加菜
                </button>
              </div>
              <p className="muted">
                {partySize(m.guests)} · {m.orders.length} 份点单 ·{' '}
                {requests.length} 道菜
              </p>
              <div className="chips">
                {requests.map((i) => (
                  <span
                    className={
                      preferences?.byDish.get(i.id)?.conflicts.size
                        ? 'pill taste-diff'
                        : 'pill'
                    }
                    key={i.id}
                  >
                    {i.name} · {i.count} 单
                    {preferences?.byDish.get(i.id)?.conflicts.size
                      ? ' · 口味不同'
                      : ''}
                  </span>
                ))}
              </div>
              <MealNotes info={preferences!} />
              {!m.orders.length && (
                <p className="muted">还没有人点菜，大厨可以先加菜。</p>
              )}
            </div>
            {!!m.plan.length && (
              <section className="panel meal-card">
                <div className="line">
                  <h2>最终菜单 · {m.plan.length} 道</h2>
                  <button className="link" onClick={() => setTab(3)}>
                    查看采购清单
                    <ChevronRight />
                  </button>
                </div>
                <FinalDishes party={m} info={preferences!} />
              </section>
            )}
            <div className="line">
              <h2>点菜记录 · {m.orders.length}</h2>
              <button
                className="link"
                onClick={() =>
                  get()
                    .then(() => say('已刷新'))
                    .catch((e) => fail(e.message))
                }
              >
                刷新记录
              </button>
            </div>
            {!dash.mail && (
              <p className="muted">未配置邮件，点菜单仅保存在厨房。</p>
            )}
            {m.orders.map((o) => (
              <OrderView r={o} key={o.id} />
            ))}
          </>
        )}
        {tab === 1 && (
          <>
            <div className="line toolbar">
              <h2>菜品管理 · {shownDishes.length}</h2>
              <button
                className="primary"
                onClick={() =>
                  dash.categories.length
                    ? setEdit({
                        id: 0,
                        name: '',
                        intro: '',
                        active: true,
                        featured: false,
                        category: selectedCategory || dash.categories[0].id,
                        ingredients: [],
                        options: [],
                        art: 0,
                        url: '',
                        image: '',
                      })
                    : say('请先新建分类')
                }
              >
                <Plus />
                添加菜品
              </button>
            </div>
            <div className="filters manage-categories">
              <Categories
                categories={dash.categories}
                counts={categoryCounts}
                cat={selectedCategory}
                onChoose={chooseCategory}
              />
            </div>
            <div className="panel">
              {!shownDishes.length && (
                <p className="muted">
                  {selectedCategory ? '这个分类还没有菜品。' : '还没有菜品。'}
                </p>
              )}
              {shownDishes.map((d) => (
                <div className="row" key={d.id}>
                  <button className="editline" onClick={() => setEdit(d)}>
                    <div className="mini">
                      <Art {...d} />
                    </div>
                    <div>
                      <b>{d.name}</b>
                      <small>
                        {dash.categories.find((c) => c.id === d.category)?.name}{' '}
                        · {d.active ? '已上架' : '已下架'} · {d.options.length}{' '}
                        个选项
                      </small>
                    </div>
                  </button>
                  <button
                    role="switch"
                    className="availability"
                    aria-checked={d.active}
                    aria-label={d.name + '上架'}
                    disabled={busy}
                    onClick={() =>
                      act('availability/' + d.id, { active: !d.active })
                    }
                  >
                    <span />
                  </button>
                  <button
                    aria-label={'更多操作 · ' + d.name}
                    className="icon"
                    onClick={() => more(d)}
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        {manageDish && (
          <Sheet title={manageDish.name} close={() => !busy && more(undefined)}>
            <div className="body settings">
              <button
                className="link"
                onClick={() => {
                  setEdit(manageDish)
                  more(undefined)
                }}
              >
                <Pencil />
                编辑菜品
              </button>
              <button
                className="link danger"
                disabled={busy}
                onClick={() =>
                  confirm(
                    '删除「' + manageDish.name + '」？以前的点菜记录会保留。',
                  ) && act('dishes/' + manageDish.id, undefined, true)
                }
              >
                <Trash />
                删除菜品
              </button>
              {error && <p role="alert">{error}</p>}
            </div>
          </Sheet>
        )}
        {tab === 2 && (
          <div className="panel">
            <h2>分类管理</h2>
            <form
              className="line toolbar"
              onSubmit={(e) => {
                e.preventDefault()
                act('categories/' + category.id, category)
              }}
            >
              <input
                placeholder="分类名称"
                aria-label="分类名称"
                maxLength={32}
                value={category.name}
                onChange={(e) => setCat({ ...category, name: e.target.value })}
                required
              />
              <button className="primary" disabled={busy}>
                {category.id ? '保存' : '添加分类'}
              </button>
              {!!category.id && (
                <button
                  className="icon"
                  type="button"
                  onClick={() => setCat({ id: 0, name: '' })}
                >
                  <X />
                </button>
              )}
            </form>
            {dash.categories.map((c) => (
              <div className="row" key={c.id}>
                <b>{c.name}</b>
                <small>
                  {dash.dishes.filter((d) => d.category === c.id).length} 道
                </small>
                <span className="spacer" />
                <button
                  className="icon"
                  onClick={() => setCat(c)}
                  aria-label={'编辑' + c.name}
                >
                  <Pencil />
                </button>
                <button
                  className="icon"
                  onClick={() =>
                    confirm('删除分类「' + c.name + '」？') &&
                    act('categories/' + c.id, undefined, true)
                  }
                  aria-label={'删除' + c.name}
                >
                  <Trash />
                </button>
              </div>
            ))}
          </div>
        )}
        {tab === 3 && m && (
          <section className="panel">
            <div className="line">
              <h2>采购清单</h2>
              <button className="link" disabled={busy} onClick={openChef}>
                {m.plan.length ? '调整菜单' : '大厨加菜'}
                <ChevronRight />
              </button>
            </div>
            {m.plan.length ? (
              <>
                <MealNotes info={preferences!} />
                <FinalDishes party={m} info={preferences!} />
              </>
            ) : (
              <p>确认菜单和份数后，按菜谱汇总食材。</p>
            )}
            {!!m.shopping.length && (
              <ShoppingList
                items={m.shopping}
                busy={busy}
                pendingOnly={pendingOnly}
                filter={filterShopping}
                toggle={(index) => act('shopping/' + m.id + '/' + index, {})}
                copyList={(text) => copy(text, say)}
              />
            )}
            {!!m.plan.length && !m.shopping.length && (
              <small>这些菜还没有填写食材。</small>
            )}
          </section>
        )}
        {tab === 4 && (
          <Pantry items={dash.ingredients} reload={get} say={say} />
        )}
        {tab === 5 && (
          <QuotesPanel quotes={dash.quotes || []} act={act} busy={busy} />
        )}
        {party && (
          <Sheet
            title={party.id ? '编辑饭局' : '新建饭局'}
            close={close}
            dirty={
              party.id
                ? party !== m
                : !!(party.title || party.starts || party.guests !== 4)
            }
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                act('meals/' + party.id, party)
              }}
            >
              <div className="body">
                <label>
                  饭局名称
                  <input
                    required
                    placeholder="例如，周末家宴"
                    maxLength={36}
                    value={party.title}
                    onChange={(e) =>
                      setParty({ ...party, title: e.target.value })
                    }
                  />
                </label>
                <label>
                  吃饭时间{party.id && !m?.starts ? '（可稍后填）' : ''}
                  <input
                    required={!party.id || !!m?.starts}
                    type="datetime-local"
                    value={party.starts}
                    onChange={(e) =>
                      setParty({ ...party, starts: e.target.value })
                    }
                  />
                </label>
                <label>
                  聚餐人数{party.id && !m?.guests ? '（可稍后填）' : ''}
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required={!party.id || !!m?.guests}
                    value={party.guests || ''}
                    onChange={(e) =>
                      setParty({ ...party, guests: Number(e.target.value) })
                    }
                  />
                </label>
                <p role="alert">{error}</p>
              </div>
              <footer>
                <button className="primary wide" disabled={busy}>
                  保存饭局
                </button>
              </footer>
            </form>
          </Sheet>
        )}
        {edit && (
          <Editor
            initial={edit}
            dash={dash}
            save={act}
            busy={busy}
            error={error}
            close={close}
          />
        )}
      </main>
    </>
  )
}

type Props = {
  dash: Dashboard
  save: Action
  busy: boolean
  close: () => void
  error: string
}
async function upload(file: File) {
  if (
    file.size > 20 * 1024 * 1024 ||
    !/^image\/(png|jpeg|webp)$/.test(file.type)
  )
    throw Error('请选择 20 MB 内的 JPG、PNG 或 WebP')
  const img = await createImageBitmap(file)
  const ratio = Math.min(1, 1200 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.width * ratio))
  canvas.height = Math.max(1, Math.round(img.height * ratio))
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.82),
  )
  if (!blob || blob.type !== 'image/webp' || blob.size > 5 * 1024 * 1024)
    throw Error('无法转成 WebP，请更换图片或浏览器')
  const t = await api<{
    name: string
    url?: string
    fields: Record<string, string>
  }>('admin/ticket', {})
  if (t.url) {
    const form = new FormData()
    Object.entries(t.fields).forEach(([k, v]) => form.append(k, v))
    form.append('file', blob, t.name)
    const result = await fetch(t.url, {
      method: 'POST',
      body: form,
      credentials: 'omit',
    })
    if (!result.ok) throw Error('图片上传失败，请检查存储配置')
  }
  return api<{ image: string; url: string }>(
    'admin/images/' + t.name,
    t.url ? {} : blob,
  )
}

function Editor({
  initial,
  dash,
  save,
  busy,
  close,
  error,
}: Props & { initial: Dish }) {
  const [d, set] = useState(initial),
    [pendingBatch, setPendingBatch] = useState(false),
    [uploading, start] = useState(false),
    [imageError, fail] = useState('')
  function change(v: Partial<Dish>) {
    set((prev) => ({ ...prev, ...v }))
  }
  function opt(i: number, v: Partial<Option>) {
    change({ options: d.options.map((o, k) => (k === i ? { ...o, ...v } : o)) })
  }
  return (
    <Sheet
      title={d.id ? '编辑菜品' : '添加菜品'}
      close={close}
      dirty={
        pendingBatch ||
        uploading ||
        JSON.stringify(d) !== JSON.stringify(initial)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save('dishes/' + d.id, {
            ...d,
            options: d.options.map((o) => ({
              ...o,
              values:
                o.kind === 'text'
                  ? []
                  : o.values.map((v) => v.trim()).filter(Boolean),
            })),
          })
        }}
      >
        <div className="body">
          <div className="line">
            <div className="mini big">
              <Art {...d} />
            </div>
            <label className="soft">
              <Upload />
              {uploading ? '上传中…' : '更换图片'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  start(true)
                  fail('')
                  try {
                    change(await upload(file))
                  } catch (e) {
                    fail((e as Error).message)
                  } finally {
                    start(false)
                  }
                }}
              />
            </label>
            {d.image && (
              <button
                type="button"
                className="icon"
                onClick={() => change({ image: '', url: '' })}
              >
                <X />
              </button>
            )}
          </div>
          <small>{dash.tos ? '图片上传至 TOS' : '图片保存在本机'}</small>
          {imageError && <p role="alert">{imageError}</p>}
          <label>
            菜名
            <input
              required
              maxLength={32}
              value={d.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <label>
            分类
            <select
              value={d.category}
              onChange={(e) => change({ category: Number(e.target.value) })}
            >
              {dash.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            菜品介绍
            <input
              maxLength={100}
              value={d.intro}
              onChange={(e) => change({ intro: e.target.value })}
            />
          </label>
          <div className="chips">
            {(['active', 'featured'] as const).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={d[k]}
                  onChange={(e) => change({ [k]: e.target.checked })}
                />
                {k === 'active' ? '上架' : '招牌菜'}
              </label>
            ))}
          </div>
          <IngredientPicker
            pending={setPendingBatch}
            items={dash.ingredients}
            chosen={d.ingredients}
            change={(ingredients) => change({ ingredients })}
          />
          <label>
            厨师备注 <small>仅自己可见</small>
            <textarea
              value={d.memo || ''}
              maxLength={500}
              onChange={(e) => change({ memo: e.target.value })}
            />
          </label>
          <h3>点菜选项</h3>
          {d.options.map((o, i) => (
            <details
              className="optbox"
              key={i}
              open={i >= initial.options.length}
            >
              <summary>
                <b>{o.name || '自定义选项'}</b>
                <small>
                  {o.kind === 'text'
                    ? '文字'
                    : o.kind === 'one'
                      ? '单选'
                      : '多选'}
                  {o.required ? ' · 必填' : ''}
                </small>
                {o.kind !== 'text' && <span>{o.values.join('、')}</span>}
              </summary>
              <div className="inline">
                <input
                  aria-label="选项名称"
                  placeholder="名称"
                  required
                  value={o.name}
                  onChange={(e) => opt(i, { name: e.target.value })}
                />
                <select
                  aria-label="选择方式"
                  value={o.kind}
                  onChange={(e) =>
                    opt(i, { kind: e.target.value as Option['kind'] })
                  }
                >
                  <option value="one">单选</option>
                  <option value="many">多选</option>
                  <option value="text">备注</option>
                </select>
                <button
                  type="button"
                  aria-label="删除选项"
                  className="icon"
                  onClick={() =>
                    change({ options: d.options.filter((_, k) => i !== k) })
                  }
                >
                  <X />
                </button>
              </div>
              {o.kind !== 'text' && (
                <input
                  required
                  placeholder="用逗号隔开，例如 小份，大份"
                  value={o.values.join('，')}
                  onChange={(e) =>
                    opt(i, { values: e.target.value.split(/[,，]/) })
                  }
                />
              )}
              <label>
                <input
                  type="checkbox"
                  checked={o.required}
                  onChange={(e) => opt(i, { required: e.target.checked })}
                />
                必填
              </label>
            </details>
          ))}
          <div className="chips">
            {presets
              .filter(
                (v) => !v.name || !d.options.find((o) => v.name === o.name),
              )
              .map((v) => (
                <button
                  type="button"
                  className="soft"
                  key={v.name}
                  onClick={() => change({ options: [...d.options, v] })}
                >
                  ＋ {v.name || '自定义选项'}
                </button>
              ))}
          </div>
        </div>
        <footer>
          {error && <p role="alert">{error}</p>}
          {pendingBatch && <small>请先加入或清空批量粘贴的食材</small>}
          <button
            className="primary grow"
            disabled={busy || uploading || pendingBatch}
          >
            保存菜品
          </button>
        </footer>
      </form>
    </Sheet>
  )
}
