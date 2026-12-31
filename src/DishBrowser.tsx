import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react'
import { Art } from './Art'
import { Sheet, type Dish, type GuestData, type Catalog } from './shared'
import { useSkin } from './Skin'

const padNumber = (n: number) => String(n).padStart(2, '0')

function ingredients(dish: Dish) {
  return dish.ingredients
    .slice(0, 3)
    .map((item) => item.name)
    .join(' · ')
}

export function Categories({
  categories,
  cat,
  onChoose,
  counts,
}: {
  categories: Catalog['categories']
  cat: number
  onChoose: (id: number) => void
  counts?: Map<number, number>
}) {
  return (
    <div className="strip">
      {[{ id: 0, name: '全部' }, ...categories].map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={cat === c.id}
          onClick={(e) => {
            onChoose(c.id)
            e.currentTarget.scrollIntoView({
              block: 'nearest',
              inline: 'nearest',
            })
          }}
        >
          {c.name}
          {counts && <span> {counts.get(c.id) || 0}</span>}
        </button>
      ))}
    </div>
  )
}

type Facet = {
  kind: 'all' | 'picked' | 'spice' | 'special' | 'food'
  name?: string
}
function spicy(d: Dish) {
  return d.options.some((o) => o.name.includes('辣'))
}
function FilterPanel({
  hasOrders,
  dishes,
  search,
  facet,
  apply,
  close,
}: {
  hasOrders: boolean
  dishes: Dish[]
  search: string
  facet: Facet
  apply: (q: string, f: Facet) => void
  close: () => void
}) {
  const [q, setQ] = useState(search)
  const [active, setActive] = useState(facet)
  const foods = new Map<string, number>()
  for (const d of dishes)
    for (const i of d.ingredients)
      foods.set(i.name, (foods.get(i.name) ?? 0) + 1)
  const choices = [...foods.keys()].sort(
    (a, b) => foods.get(b)! - foods.get(a)!,
  )
  const chip = (f: Facet, title: string) => (
    <button
      type="button"
      key={f.kind + title}
      aria-pressed={f.kind === active.kind && f.name === active.name}
      onClick={() => setActive(f)}
    >
      {title}
    </button>
  )
  return (
    <Sheet title="筛菜" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(q, active)
        }}
      >
        <div className="body facets">
          <input
            type="search"
            aria-label="搜菜名或食材"
            placeholder="搜菜名或食材"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="chips">
            {chip({ kind: 'all' }, '全部')}
            {chip({ kind: 'special' }, '招牌菜')}
            {hasOrders && chip({ kind: 'picked' }, '同桌已点')}
            {chip({ kind: 'spice' }, '辣度可选')}
          </div>
          <h3>按食材筛选</h3>
          <div className="chips">
            {choices.map((name) => chip({ kind: 'food', name }, name))}
          </div>
        </div>
        <footer>
          <button
            type="button"
            className="soft"
            onClick={() => apply('', { kind: 'all' })}
          >
            重置
          </button>
          <button type="submit" className="primary grow">
            查看菜品
          </button>
        </footer>
      </form>
    </Sheet>
  )
}

export function useDishFilters() {
  const [cat, setCat] = useState(0)
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false)
  const [facet, setFacet] = useState<Facet>({ kind: 'all' })
  return useMemo(
    () => ({
      cat,
      setCat,
      search,
      setSearch,
      searching,
      setSearching,
      facet,
      setFacet,
    }),
    [cat, search, searching, facet],
  )
}

export function DishBrowser({
  categories,
  dishes,
  counts,
  filters,
  selection,
  renderAction,
  setCurrent,
  description,
  warning,
  chef = false,
}: Catalog & {
  counts: GuestData['counts']
  filters: ReturnType<typeof useDishFilters>
  selection: (id: number) => string | undefined
  renderAction: (dish: Dish) => ReactNode
  setCurrent: (dish: Dish) => void
  description?: (dish: Dish) => string
  warning?: (dish: Dish) => string
  chef?: boolean
}) {
  const { cat, setCat, search, setSearch, searching, setSearching } = filters
  const skin = useSkin()
  const alt = skin !== 'classic'
  const { facet, setFacet } = filters
  const [filterOpen, setFilterOpen] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const catalog = useRef<HTMLElement>(null)
  const [slide, setSlide] = useState(0)
  const q = search.trim().toLowerCase()
  const orderCounts = useMemo(
    () => new Map(counts.map((item) => [item.id, item.count])),
    [counts],
  )
  const { featured, groups, matches } = useMemo(() => {
    const featured = dishes.filter((d) => d.featured)
    const matches = dishes.filter((d) => {
      if (alt) {
        if (
          facet.kind === 'food' &&
          !d.ingredients.some((i) => i.name === facet.name)
        )
          return false
        if (facet.kind === 'special' && !d.featured) return false
        if (facet.kind === 'picked' && !orderCounts.get(d.id)) return false
        if (facet.kind === 'spice' && !spicy(d)) return false
      }
      return (
        !q ||
        [d.name, d.intro, ...d.ingredients.map((i) => i.name)]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
    })
    const groups = categories.map((c) => ({
      ...c,
      items: matches.filter((d) => d.category === c.id),
    }))
    const ungrouped = matches.filter(
      (d) => !categories.some((c) => c.id === d.category),
    )
    if (ungrouped.length)
      groups.push({ id: -1, name: '其他', items: ungrouped })
    return { featured, groups, matches }
  }, [categories, dishes, alt, facet, orderCounts, q])
  const sections = groups.filter(
    (g) => g.items.length && (!cat || g.id === cat),
  )
  const picks = !alt && !chef && !q && !cat && featured.length > 0
  const activeFilter = alt && (facet.kind !== 'all' || (skin === 'pop' && q))

  function choose(id: number) {
    setCat(id)
    setSlide(0)
    if (!id) rail.current?.scrollTo(0, 0)
    requestAnimationFrame(() => {
      if (!id && !chef && !q) window.scrollTo(0, 0)
      else catalog.current?.scrollIntoView({ block: 'start' })
    })
  }

  function move(direction: number) {
    const el = rail.current
    if (!el) return
    const card = el.children[1] as HTMLElement | undefined
    if (card)
      el.scrollBy({
        left:
          direction *
          (card.offsetLeft - (el.children[0] as HTMLElement).offsetLeft),
        behavior: 'smooth',
      })
  }

  function card(d: Dish, index: number, feature: boolean) {
    // Reuse the strip's 480px file when the same dish appears in the list.
    const large =
      feature ||
      skin === 'pop' ||
      (picks && d.featured) ||
      (skin === 'draft' && d === dishes[0] && d.featured)
    const first = feature ? index === 0 : !picks && d === sections[0]?.items[0]
    const picked = selection(d.id)
    const count = orderCounts.get(d.id) || 0
    const alert = warning?.(d)
    const sub = ingredients(d)
    const selectedFlavor = !chef && picked
    const detail = selectedFlavor || description?.(d) || d.intro
    const tag = d.featured
      ? '主厨精选'
      : d.options.some((o) => o.name.includes('辣'))
        ? '辣度可选'
        : ''
    return (
      <article
        key={d.id}
        className={`${feature ? 'feat-card' : 'dish-row'}${picked ? ' picked' : ''}`}
      >
        <button
          className="dish-detail"
          aria-label={'查看' + d.name}
          aria-description={count ? count + ' 份点单' : undefined}
          onClick={() => setCurrent(d)}
        />
        <div className={feature ? 'feat-art' : 'dish-thumb'}>
          <Art
            {...d}
            preview={large ? 480 : 240}
            priority={first ? 'first' : 'nearby'}
          />
          {feature && (
            <span className="plate-number">{padNumber(index + 1)}</span>
          )}
          {skin === 'pop' && d.featured && (
            <span className="special-mark">招牌</span>
          )}
          {count > 0 && (
            <span className="plate-count" aria-hidden="true">
              {count}
            </span>
          )}
        </div>
        <div className="dish-body">
          <h3>
            {d.name}
            {skin === 'draft' && d.featured && (
              <span className="special-mark">招牌</span>
            )}
            {alt && spicy(d) && <span className="heat-mark">可选辣</span>}
          </h3>
          {alert && <div className="taste-warning">{alert}</div>}
          {(!alt || chef) && sub && <div className="dish-meta">{sub}</div>}
          {!feature && detail && (skin !== 'pop' || chef) && (
            <p
              className={
                selectedFlavor ? 'dish-desc selected-flavor' : 'dish-desc'
              }
            >
              {detail}
            </p>
          )}
          {!feature && chef && picked && (
            <div className="chosen-pill">{picked}</div>
          )}
          <div className="dish-foot">
            <span>
              {alt
                ? chef
                  ? ''
                  : (skin === 'pop' && picked) || sub
                : feature
                  ? picked || d.intro
                  : tag}
            </span>
            {renderAction(d)}
          </div>
        </div>
      </article>
    )
  }

  return (
    <>
      {filterOpen && (
        <FilterPanel
          hasOrders={orderCounts.size > 0}
          dishes={dishes}
          search={search}
          facet={facet}
          close={() => setFilterOpen(false)}
          apply={(s, f) => {
            setFacet(f)
            setSearch(s)
            setSearching(false)
            setFilterOpen(false)
            choose(0)
          }}
        />
      )}
      {skin !== 'pop' && (chef || searching || search) && (
        <div className="catalog-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="搜菜名或食材"
            aria-label="搜菜名或食材"
            autoFocus={!chef}
            value={search}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearch('')
                setSearching(false)
              }
            }}
            onChange={(e) => {
              setSearch(e.target.value)
              setCat(0)
              setSlide(0)
            }}
          />
          {(!chef || search) && (
            <button
              type="button"
              aria-label="关闭搜索"
              onClick={() => {
                setSearch('')
                setSearching(false)
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
      )}
      {picks && (
        <section className="featured-block" aria-label="主厨精选">
          <div className="selection-head">
            <h2>
              主厨精选
              <Star size="0.9em" fill="currentColor" aria-hidden="true" />
            </h2>
            <div className="selection-counter">
              <span>
                {padNumber(Math.min(slide + 1, featured.length))} —{' '}
                {padNumber(featured.length)}
              </span>
              {featured.length > 1 && (
                <div className="rail-controls">
                  <button
                    aria-label="上一道精选"
                    disabled={slide === 0}
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    aria-label="下一道精选"
                    disabled={slide >= featured.length - 1}
                    onClick={() => move(1)}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div
            className="featured-strip"
            ref={rail}
            data-size={Math.min(featured.length, 4)}
            onScroll={(e) => {
              const el = e.currentTarget
              const overflow = el.scrollWidth - el.clientWidth
              if (overflow > 0)
                setSlide(
                  Math.round(
                    (el.scrollLeft / overflow) * (featured.length - 1),
                  ),
                )
            }}
          >
            {featured.map((d, i) => card(d, i, true))}
          </div>
        </section>
      )}
      <section ref={catalog} className="catalog" aria-label="菜品目录">
        <nav className="index-rail" aria-label="菜品分类">
          {[{ id: 0, name: '全部菜品' }, ...groups].map((c, i) => (
            <button
              type="button"
              key={c.id}
              aria-pressed={c.id === cat}
              onClick={() => choose(c.id)}
            >
              {!alt && <span>{padNumber(i)}</span>}
              {alt && !i ? '全部' : c.name}
              {alt && (skin === 'draft' || !i) && (
                <span>
                  {padNumber(i ? groups[i - 1].items.length : matches.length)}
                </span>
              )}
            </button>
          ))}
          {alt && (
            <button
              className="filter-launch"
              aria-label="筛菜"
              aria-haspopup="dialog"
              data-active={!!activeFilter}
              onClick={() => setFilterOpen(true)}
            >
              <Search size={13} />
              {skin === 'draft' ? '食材' : '筛菜'}
            </button>
          )}
        </nav>
        <div className="menu-column">
          {activeFilter && (
            <button
              className="clear-filter"
              onClick={() => {
                setFacet({ kind: 'all' })
                setSearch('')
                choose(0)
              }}
            >
              {[
                skin === 'pop' && q,
                facet.name ||
                  {
                    special: '招牌菜',
                    picked: '同桌已点',
                    spice: '辣度可选',
                    all: '',
                    food: '',
                  }[facet.kind],
              ]
                .filter(Boolean)
                .join(' · ')}{' '}
              <X size={12} />
            </button>
          )}
          {sections.map((group) => (
            <section key={group.id}>
              <div className="cat-divider">
                {skin === 'draft' && (
                  <span>{padNumber(groups.indexOf(group) + 1)}</span>
                )}
                <h2>{group.name}</h2>
                <span>
                  {!alt && padNumber(groups.indexOf(group) + 1) + ' / '}
                  {padNumber(group.items.length)}
                </span>
              </div>
              <div className="dish-list">
                {group.items.map((d, i) => card(d, i, false))}
              </div>
            </section>
          ))}
          {!sections.length && (
            <div className="empty">
              {q ? '没有找到相关菜品' : '这个分类暂时没有菜品'}
              <button
                className="soft"
                onClick={() => {
                  setSearch('')
                  setFacet({ kind: 'all' })
                  choose(0)
                }}
              >
                查看全部菜品
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export function DishOptions({
  dish: d,
  answers,
  set,
  chef = false,
}: {
  dish: Dish
  answers: Record<string, string[]>
  set: (answers: Record<string, string[]>) => void
  chef?: boolean
}) {
  return d.options.map((o) => {
    if (chef && o.kind === 'text' && o.name === '备注') return null
    const v = answers[o.name] || []
    const change = (a: string[]) => set({ ...answers, [o.name]: a })
    return (
      <div className="option" key={o.name}>
        <b>{o.name}</b>{' '}
        <small>
          {o.kind === 'many' ? '多选' : o.kind === 'one' ? '单选' : ''}{' '}
          {!chef && o.required && <strong>必填</strong>}
        </small>
        {o.kind === 'text' ? (
          <input
            aria-label={o.name}
            placeholder={chef ? '填写做法' : '可以告诉大厨你的偏好'}
            maxLength={120}
            value={v[0] || ''}
            onChange={(e) => change(e.target.value ? [e.target.value] : [])}
          />
        ) : (
          <div className={'chips ' + o.kind} role="group" aria-label={o.name}>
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
                <span className="choice-mark">
                  {o.kind === 'many' && v.includes(a) && <Check size={12} />}
                </span>
                {a}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  })
}
