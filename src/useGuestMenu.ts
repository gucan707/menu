import { apiBase, published } from './endpoints'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { GuestData } from './shared'

const FALLBACK_QUOTES = [
  '本店荣获我家客厅米其林零星推荐',
  '欢迎光临熊猫大酒楼，本店免单，但洗碗名额有限，先到先得',
  '本店所有菜品均采用大概、好像、差不多精准调味法',
]

function chooseQuote(data?: GuestData, previous?: string) {
  const pool = data?.quotes?.length ? data.quotes : FALLBACK_QUOTES
  if (pool.length === 1) return pool[0]
  const choices = pool.filter((q) => q !== previous)
  return choices[Math.floor(Math.random() * choices.length)] ?? pool[0]
}

function initialMenu(invite: string) {
  const seed = document.getElementById('menu-data')
  if (!seed?.textContent) return
  try {
    const data: GuestData = JSON.parse(seed.textContent)
    if (
      Array.isArray(data.categories) &&
      Array.isArray(data.dishes) &&
      Array.isArray(data.counts) &&
      Array.isArray(data.quotes) &&
      (invite ? data.meal?.token === invite : data.meal === null)
    )
      return {
        data,
        tag: seed.dataset.version ? 'W/"' + seed.dataset.version + '"' : '',
      }
  } catch {
    // Older or incomplete HTML can still load via the live API.
  }
}

// An invitation is a separate page load. Its validator stays in this tab only.
export function useGuestMenu(invite: string, tab: number) {
  const [snapshot, setSnapshot] = useState(() => initialMenu(invite))
  const data = snapshot?.data
  const tag = useRef(snapshot?.tag)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [quote, setQuote] = useState(() => chooseQuote(data))
  const current = useRef<AbortController | null>(null)
  const seeded = useRef(!!data)
  const load = useCallback(
    async (manual = false) => {
      current.current?.abort()
      const controller = new AbortController()
      current.current = controller
      setRefreshing(manual)
      const timer = window.setTimeout(() => {
        controller.abort()
        if (current.current === controller)
          setError('加载菜单超时，请检查网络后重试。')
      }, 15000)
      try {
        if (published && !invite) {
          const cdn = new AbortController()
          const cancel = () => cdn.abort()
          const timeout = window.setTimeout(cancel, 3500)
          controller.signal.addEventListener('abort', cancel)
          try {
            const publicMenu = await fetch('/menu.json', {
              // Match the anonymous preload so the browser can reuse its response.
              credentials: 'same-origin',
              signal: cdn.signal,
            })
            if (!publicMenu.ok) throw new Error('Snapshot unavailable')
            const result = await publicMenu.json()
            if (
              !Number.isFinite(result.validUntil) ||
              result.validUntil * 1000 <= Date.now() ||
              result.meal !== null ||
              !Array.isArray(result.dishes) ||
              !Array.isArray(result.categories) ||
              !Array.isArray(result.quotes) ||
              !Array.isArray(result.counts) ||
              result.counts.length ||
              result.total !== 0
            )
              throw new Error('Invalid snapshot')
            if (controller.signal.aborted) return
            const version = publicMenu.headers.get('ETag') || ''
            if (!version || version !== tag.current) {
              tag.current = version
              setSnapshot({ data: result, tag: version })
              setQuote((prev) =>
                result.quotes.includes(prev) ? prev : chooseQuote(result),
              )
            }
            setError('')
            return
          } catch {
            if (controller.signal.aborted) return
            // Maintenance and missing snapshots are resolved by the live API.
            tag.current = ''
          } finally {
            clearTimeout(timeout)
            controller.signal.removeEventListener('abort', cancel)
          }
        }
        const response = await fetch(
          apiBase + 'menu?token=' + encodeURIComponent(invite),
          {
            credentials: 'include',
            headers: {
              'X-Menu': '1',
              ...(tag.current ? { 'If-None-Match': tag.current } : {}),
            },
            signal: controller.signal,
          },
        )
        if (response.status !== 304) {
          const result = await response.json()
          if (response.status === 503) {
            setSnapshot(undefined)
            tag.current = ''
          }
          if (!response.ok)
            throw new Error(result.detail || '菜单加载失败，请稍后重试')
          if (controller.signal.aborted) return
          tag.current = response.headers.get('ETag') || ''
          setSnapshot({ data: result, tag: tag.current })
          setQuote((prev) =>
            result.quotes?.includes(prev) ? prev : chooseQuote(result),
          )
        }
        if (!controller.signal.aborted) setError('')
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof TypeError
              ? '暂时无法连接菜单，请检查网络后重试。'
              : (e as Error).message,
          )
      } finally {
        clearTimeout(timer)
        if (current.current === controller) {
          current.current = null
          setRefreshing(false)
        }
      }
    },
    [invite],
  )

  useEffect(() => {
    if (tab === 2) return
    if (!seeded.current) void load()
    seeded.current = false
    const poll = window.setInterval(() => {
      if (!document.hidden && !current.current) void load()
    }, 30000)
    return () => {
      clearInterval(poll)
      current.current?.abort()
    }
  }, [tab, load])

  return {
    data,
    error,
    refreshing,
    refresh: () => load(true),
    quote,
    rollQuote: () => setQuote((prev) => chooseQuote(data, prev)),
  }
}
