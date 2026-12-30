import { useRef, useState, type ReactNode } from 'react'
import { Check, Flame, Heart, Search, Star } from 'lucide-react'
import { Art } from './Art'
import type { Dish, GuestData, Catalog } from './shared'

function hasSpicyOption(d: Dish) {
  return d.options.some((o) => o.name.includes('辣'))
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
            const bar = e.currentTarget.closest('.filters')
            if (bar && bar.getBoundingClientRect().top <= 0)
              bar.scrollIntoView({ block: 'start' })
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

export function useDishFilters() {
  const [cat, setCat] = useState(0)
  const [search, setSearch] = useState('')
  return { cat, setCat, search, setSearch }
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
  const { cat, setCat, search, setSearch } = filters
  const filterRef = useRef<HTMLDivElement>(null)
  function revealResults() {
    const el = filterRef.current
    if (el && el.getBoundingClientRect().top <= 0)
      el.scrollIntoView({ block: 'start' })
  }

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

  const showingPicks = !chef && !cat && !q && featured.length > 0
  if (showingPicks)
    visible.sort((a, b) => Number(a.featured) - Number(b.featured))

  return (
    <>
      <div className="filters" ref={filterRef}>
        <Categories categories={categories} cat={cat} onChoose={setCat} />
        <label className="search">
          <Search size={16} />
          <input
            type="search"
            placeholder="搜菜名或食材"
            aria-label="搜菜名或食材"
            value={search}
            onChange={(e) => {
              revealResults()
              setSearch(e.target.value)
            }}
          />
        </label>
      </div>

      {showingPicks && (
        <section className="featured-block">
          <div className="sec-head">
            <h2>
              <Star size={15} fill="currentColor" /> 主厨推荐
            </h2>
          </div>
          <div
            className="featured-strip"
            data-size={Math.min(featured.length, 4)}
          >
            {featured.map((d) => {
              const picked = selection(d.id)
              const count = counts.find((x) => x.id === d.id)?.count || 0
              return (
                <div
                  className={'feat-card' + (picked ? ' picked' : '')}
                  key={d.id}
                >
                  <button
                    className="dish-detail"
                    aria-label={'查看' + d.name}
                    onClick={() => setCurrent(d)}
                  />
                  <div className="feat-art">
                    <Art {...d} preview={480} />
                  </div>
                  <div className="feat-body">
                    <div className="feat-meta">
                      <b>{d.name}</b>
                      <small>
                        {picked
                          ? picked
                          : count
                            ? `${count} 份点单`
                            : d.intro.split(/[，。！,]/)[0] || '招牌拿手'}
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

      {showingPicks && (
        <div className="sec-head">
          <h2>全部菜品</h2>
          <span>{visible.length} 道</span>
        </div>
      )}
      <div className="dish-list">
        {visible.map((d) => {
          const picked = selection(d.id)
          const alert = warning?.(d)
          const count = counts.find((x) => x.id === d.id)?.count || 0

          return (
            <div className={'dish-row' + (picked ? ' picked' : '')} key={d.id}>
              <button
                className="dish-detail"
                aria-label={'查看' + d.name}
                onClick={() => setCurrent(d)}
              />
              <div className="dish-thumb">
                <Art {...d} preview={240} />
              </div>
              <div className="dish-body">
                <div className="dish-top">
                  <h3>{d.name}</h3>
                  {!picked && d.featured && (
                    <span className="tag-star">
                      <Star size={10} fill="currentColor" /> 招牌
                    </span>
                  )}
                  {!picked && hasSpicyOption(d) && (
                    <span className="tag-spicy">
                      <Flame size={10} fill="currentColor" /> 辣度可选
                    </span>
                  )}
                </div>
                {alert && <div className="taste-warning">{alert}</div>}
                <p className="dish-desc">
                  {description?.(d) || d.intro || '今日拿手家常菜'}
                </p>
                {!picked && (
                  <div className="dish-meta">
                    {count > 0 && (
                      <span className="meta-heart">
                        <Heart size={11} fill="currentColor" /> {count} 份点单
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
                )}
                {picked && <div className="chosen-pill">{picked}</div>}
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
