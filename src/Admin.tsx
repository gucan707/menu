import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ClipboardCopy,
  Download,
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
  Sheet,
  OrderView,
  type Dashboard,
  type Dish,
  type Party,
  type Option,
  type Message,
  type Meal,
} from './shared'
import { Bear, Art } from './Art'

type Action = (url: string, data?: unknown, del?: boolean) => Promise<void>
const sections = ['饭局', '菜品', '分类', '采购清单']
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
    setDash(d)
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
      if (url.startsWith('plan/')) setTab(3)
      setEdit(undefined)
      setParty(undefined)
      setPlan(false)
      if (!url.startsWith('shopping/')) say(del ? '已删除' : '保存成功')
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
          <Bear />
          熊家厨房
        </a>
        <a className="manage-link" href="/">
          <ArrowLeft size={17} />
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
            <Bear />
            <h2>厨房管理</h2>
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
  return (
    <>
      {title()}
      <main className="wrap admin">
        <div className="line toolbar">
          <div className="strip">
            {sections.map((s, i) => (
              <button
                key={s}
                aria-pressed={tab === i}
                onClick={() => {
                  setTab(i)
                  fail('')
                }}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="tools">
            <a className="link" href="/api/admin/export" download>
              <Download />
              导出数据
            </a>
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
        {error && <p role="alert">{error}</p>}
        {(tab === 0 || tab === 3) && (
          <>
            <div className="line toolbar">
              <select
                aria-label="选择饭局"
                value={m?.id || 0}
                onChange={(e) => select(Number(e.target.value))}
              >
                {dash.meals.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.starts.slice(0, 10)} · {x.title}
                  </option>
                ))}
              </select>
              <button
                className="primary"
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
            </div>
            {!m && <div className="empty">创建一场饭局，发链接给朋友吧</div>}
          </>
        )}
        {tab === 0 && m && (
          <>
            <div className="panel">
              <div className="line">
                <h2>{m.title}</h2>
                <button className="link" onClick={() => setParty(m)}>
                  <Pencil />
                  编辑
                </button>
              </div>
              <p>
                {when(m.starts)} · {m.guests} 人 ·{' '}
                {m.opened ? '点菜中' : '已截止'}
              </p>
              <div className="chips">
                <button className="primary" onClick={() => copy(invite, say)}>
                  <Link2 />
                  复制邀请链接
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
            <div className="panel">
              <div className="line">
                <h2>大家想吃</h2>
                <button className="link" onClick={() => setPlan(true)}>
                  确定菜单
                  <ChevronRight />
                </button>
              </div>
              <div className="chips">
                {choices(m).map((i) => (
                  <span className="pill" key={i.id}>
                    {i.name} · {i.count} 人
                  </span>
                ))}
              </div>
              {!m.orders.length && (
                <p className="muted">暂时没有人点菜，也可以直接确定菜单。</p>
              )}
            </div>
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
              <h2>菜品管理 · {dash.dishes.length}</h2>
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
                        category: dash.categories[0].id,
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
            <div className="panel">
              {dash.dishes.map((d) => (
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
                    className="icon"
                    aria-label={'编辑' + d.name}
                    onClick={() => setEdit(d)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon"
                    aria-label={'删除' + d.name}
                    onClick={() =>
                      confirm(
                        '删除「' + d.name + '」？以前的点菜记录会保留。',
                      ) && act('dishes/' + d.id, undefined, true)
                    }
                  >
                    <Trash />
                  </button>
                </div>
              ))}
            </div>
          </>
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
              <button className="link" onClick={() => setPlan(true)}>
                {m.plan.length ? '调整份数' : '确定菜单'}
                <ChevronRight />
              </button>
            </div>
            <p>
              {m.plan.map((d) => d.name + ' × ' + d.servings).join('、') ||
                '确认菜单和份数后，按菜谱汇总食材。'}
            </p>
            {m.shopping.map((item, i) => (
              <button
                key={i}
                className={'row shopping' + (item.done ? ' done' : '')}
                disabled={busy}
                onClick={() => act('shopping/' + m.id + '/' + i, {})}
              >
                <span>{item.done && <Check />}</span>
                {item.name}
                <span className="spacer" />
                {item.amount ?? '适量'}
                {item.unit}
              </button>
            ))}
            {!!m.shopping.length && (
              <button
                className="soft"
                onClick={() =>
                  copy(
                    m.shopping
                      .map(
                        (v) =>
                          (v.done ? '☑ ' : '□ ') +
                          v.name +
                          ' ' +
                          (v.amount ?? '适量') +
                          v.unit,
                      )
                      .join('\n'),
                    say,
                  )
                }
              >
                <ClipboardCopy />
                复制清单
              </button>
            )}
            {!!m.plan.length && !m.shopping.length && (
              <small>这些菜还没有填写食材。</small>
            )}
          </section>
        )}
        {party && (
          <Sheet title={party.id ? '编辑饭局' : '新建饭局'} close={close}>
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
                  吃饭时间
                  <input
                    required
                    type="datetime-local"
                    value={party.starts}
                    onChange={(e) =>
                      setParty({ ...party, starts: e.target.value })
                    }
                  />
                </label>
                <label>
                  聚餐人数
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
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
        {plan && m && (
          <Planner
            party={m}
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

function choices(m: Party) {
  const all = new Map<number, { id: number; name: string; count: number }>()
  for (const o of m.orders)
    for (const d of o.items)
      all.set(d.id, {
        id: d.id,
        name: d.name,
        count: (all.get(d.id)?.count || 0) + 1,
      })
  return [...all.values()].sort((a, b) => b.count - a.count)
}
type Props = {
  dash: Dashboard
  save: Action
  busy: boolean
  close: () => void
  error: string
}
function Planner({
  party: m,
  dash,
  save,
  busy,
  close,
  error,
}: Props & { party: Party }) {
  const list = choices(m)
  const dishes = [
    ...new Map(
      [...list, ...dash.dishes, ...m.plan].map((d) => [d.id, d]),
    ).values(),
  ]
  const [nums, set] = useState<Record<number, number>>(
    Object.fromEntries(
      m.plan.length
        ? m.plan.map((d) => [d.id, d.servings])
        : list.map((d) => [d.id, 1]),
    ),
  )
  return (
    <Sheet title="确定菜单" close={close}>
      <div className="body">
        <p>
          每道被点的菜默认做 1
          份。确认后截止点菜，重新汇总食材并重置勾选。口味和加量请参考订单手动调整。
        </p>
        {dishes.map((d) => (
          <div className="row" key={d.id}>
            <b>{d.name}</b>
            <small>{list.find((v) => v.id === d.id)?.count || 0} 人想吃</small>
            <span className="spacer" />
            <button
              className="icon"
              aria-label={d.name + '减少'}
              disabled={!nums[d.id]}
              onClick={() => set({ ...nums, [d.id]: nums[d.id] - 1 })}
            >
              −
            </button>
            {nums[d.id] || 0}
            <button
              className="icon"
              disabled={nums[d.id] >= 99}
              aria-label={d.name + '增加'}
              onClick={() => set({ ...nums, [d.id]: (nums[d.id] || 0) + 1 })}
            >
              +
            </button>
          </div>
        ))}
        <p role="alert">{error}</p>
      </div>
      <footer>
        <button
          className="primary wide"
          disabled={busy}
          onClick={() =>
            save(
              'plan/' + m.id,
              Object.entries(nums)
                .filter(([, v]) => v)
                .map(([id, servings]) => ({ id: Number(id), servings })),
            )
          }
        >
          生成采购清单
        </button>
      </footer>
    </Sheet>
  )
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
    [uploading, start] = useState(false),
    [imageError, fail] = useState('')
  function change(v: Partial<Dish>) {
    set((prev) => ({ ...prev, ...v }))
  }
  function opt(i: number, v: Partial<Option>) {
    change({ options: d.options.map((o, k) => (k === i ? { ...o, ...v } : o)) })
  }
  return (
    <Sheet title={d.id ? '编辑菜品' : '添加菜品'} close={close}>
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
          <h3>
            每份食材 <small>选填</small>
          </h3>
          {d.ingredients.map((item, i) => (
            <div className="inline ing" key={i}>
              <input
                placeholder="食材"
                required
                value={item.name}
                onChange={(e) =>
                  change({
                    ingredients: d.ingredients.map((a, k) =>
                      i === k ? { ...a, name: e.target.value } : a,
                    ),
                  })
                }
              />
              <input
                type="number"
                step="any"
                min={0.001}
                placeholder="适量"
                value={item.amount ?? ''}
                onChange={(e) =>
                  change({
                    ingredients: d.ingredients.map((a, k) =>
                      i === k
                        ? {
                            ...a,
                            amount:
                              e.target.value === ''
                                ? null
                                : Number(e.target.value),
                          }
                        : a,
                    ),
                  })
                }
              />
              <input
                placeholder="单位"
                value={item.unit}
                onChange={(e) =>
                  change({
                    ingredients: d.ingredients.map((a, k) =>
                      i === k ? { ...a, unit: e.target.value } : a,
                    ),
                  })
                }
              />
              <button
                className="icon"
                type="button"
                aria-label="删除食材"
                onClick={() =>
                  change({
                    ingredients: d.ingredients.filter((_, k) => i !== k),
                  })
                }
              >
                <X />
              </button>
            </div>
          ))}
          <button
            className="soft"
            type="button"
            onClick={() =>
              change({
                ingredients: [
                  ...d.ingredients,
                  { name: '', amount: null, unit: '' },
                ],
              })
            }
          >
            <Plus />
            添加食材
          </button>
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
            <div className="optbox" key={i}>
              <div className="inline">
                <input
                  placeholder="名称"
                  required
                  value={o.name}
                  onChange={(e) => opt(i, { name: e.target.value })}
                />
                <select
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
            </div>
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
          <button className="primary grow" disabled={busy || uploading}>
            保存菜品
          </button>
        </footer>
      </form>
    </Sheet>
  )
}
