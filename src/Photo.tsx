import { useEffect, useRef } from 'react'

// The native lazy-loading margin can span several screens. Share one observer
// for the entire menu, including the horizontally scrolling selection strip.
let observer: IntersectionObserver | undefined
function observe(image: HTMLImageElement) {
  observer ??= new IntersectionObserver(
    (entries, io) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        const img = target as HTMLImageElement
        if (img.dataset.src) img.src = img.dataset.src
        io.unobserve(img)
      }
    },
    { rootMargin: '180px 90px' },
  )
  observer.observe(image)
  return () => observer?.unobserve(image)
}

const base = import.meta.env.BASE_URL
const photoKey =
  /^https:\/\/tos\.xiong35\.cn\/apps\/menu\/dishes\/([0-9a-f]{32}\.webp)$/
export type PhotoOptions = {
  preview?: 240 | 480
  priority?: 'first' | 'nearby'
}

export function Photo({
  url,
  name,
  preview,
  priority,
}: PhotoOptions & { url: string; name: string }) {
  const key = preview && base.startsWith('https://') && photoKey.exec(url)?.[1]
  const src = key ? base + 'images/' + preview + '/' + key : url
  const ref = useRef<HTMLImageElement>(null)
  const defer =
    priority === 'nearby' && typeof IntersectionObserver !== 'undefined'
  useEffect(() => {
    const img = ref.current
    if (defer && img && !img.hasAttribute('src')) return observe(img)
  }, [defer, src])
  return (
    <div className="art photo">
      <img
        key={src}
        ref={ref}
        alt={name}
        loading={priority === 'first' || defer ? 'eager' : 'lazy'}
        fetchPriority={priority === 'first' ? 'high' : 'auto'}
        decoding="async"
        data-src={defer ? src : undefined}
        src={defer ? undefined : src}
        onLoad={(event) => {
          event.currentTarget.dataset.ready = 'true'
        }}
        onError={(event) => {
          const img = event.currentTarget
          if (key && img.src !== url) img.src = url
          else img.dataset.ready = 'true'
        }}
      />
    </div>
  )
}
