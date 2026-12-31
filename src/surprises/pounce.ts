import { clamp, mix, type PinPhoto, type Scene } from './motion'

function pickPhoto() {
  const top =
    document.querySelector('.menu-header')?.getBoundingClientRect().bottom ?? 0
  const photos = Array.from(
    document.querySelectorAll<HTMLElement>('.guest [data-menu-photo] > .art'),
  ).filter((el) => {
    const img = el.querySelector('img')
    if (img ? !img.complete || !img.naturalWidth : !el.querySelector('svg'))
      return false
    const r = el.getBoundingClientRect()
    if (
      r.width < 60 ||
      r.left < 0 ||
      r.right > innerWidth ||
      r.top < top + 20 ||
      r.bottom > innerHeight - 125
    )
      return false
    return el
      .closest('article')
      ?.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      )
  })
  return photos[Math.floor(Math.random() * photos.length)]
}

export async function pounce(
  layer: HTMLElement,
  signal: AbortSignal,
  pin: PinPhoto,
): Promise<Scene | undefined> {
  // Load only Doupi's running, waving and jumping rows, in a lazy JS chunk
  // so both the origin and the menu CDN serve the same artwork.
  const sheet = new Image()
  sheet.src = (await import('./doupi.webp?inline')).default
  await sheet.decode()
  if (signal.aborted) return
  const photo = pickPhoto()
  if (!photo) return
  const slot = photo.parentElement!
  const { width: w, height: h, left } = photo.getBoundingClientRect()
  const dir = left + w / 2 < innerWidth / 2 ? 1 : -1
  const size = Math.min(84, Math.max(62, w * 0.69))
  const cat = document.createElement('canvas')
  cat.width = 120
  cat.height = 130
  cat.className = 'doupi'
  cat.style.width = size + 'px'
  const ctx = cat.getContext('2d')!
  let pinned = false
  function toss(rect: DOMRect) {
    const dish = document.createElement('div')
    dish.className = 'tossed-dish'
    const width = Math.min(w * 0.83, innerWidth * 0.2, 104)
    const height = (width * h) / w
    const centerY = rect.top + rect.height / 2
    // Anchor to the viewport, including after rotation or a change in browser chrome.
    dish.style.width = width + 'px'
    dish.style.height = height + 'px'
    dish.style[dir === 1 ? 'right' : 'left'] = '16px'
    dish.style.top = `clamp(110px, ${((centerY + 30) / innerHeight) * 100}dvh - ${height / 2}px, 100dvh - ${height + 132}px)`
    dish.style.borderRadius = getComputedStyle(photo!).borderRadius
    dish.append(photo!.cloneNode(true))
    pin(slot.dataset.menuPhoto!, dish)
    pinned = true
    const end = dish.getBoundingClientRect()
    const dx = rect.left + rect.width / 2 - end.left - width / 2
    const dy = centerY - end.top - height / 2
    const frame = (t: number, lift: number, turn: number) => ({
      transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t) - lift}px) rotate(${turn * dir}deg) scale(${mix(w / width, 1, t)})`,
    })
    const landing = frame(1, 0, 344)
    dish.style.transform = landing.transform
    dish.animate(
      [
        frame(0, 0, 0),
        frame(0.48, Math.min(84, rect.top * 0.55), 156),
        frame(0.94, 0, 325),
        frame(0.98, 12, 353),
        landing,
      ],
      { duration: 760, easing: 'ease-out' },
    )
  }
  const spark = document.createElement('div')
  spark.className = 'paw-spark'
  layer.append(cat, spark)
  let last = -1
  function pose(row: number, frame: number) {
    if (last === row * 8 + frame) return
    last = row * 8 + frame
    ctx.clearRect(0, 0, 120, 130)
    ctx.drawImage(sheet, frame * 120, row * 130, 120, 130, 0, 0, 120, 130)
  }
  const impact = 1000
  const arc = (t: number) => 4 * t * (1 - t)
  return {
    draw(ms) {
      if (ms > 2460 || !slot.isConnected) return false
      const rect = slot.getBoundingClientRect()
      if (
        Math.abs(left - rect.left) > 1 ||
        rect.bottom < 0 ||
        rect.top > innerHeight
      )
        return false
      const edge = dir === 1 ? rect.left : rect.right
      const y = rect.top + h * 0.54
      const contact =
        edge +
        dir *
          Math.max(
            0,
            size * 0.48 - Math.min(rect.left, innerWidth - rect.right),
          )
      const ready = contact - dir * size * 0.58
      const rest = rect.left + w / 2
      const approach =
        dir === 1
          ? Math.max(-size, ready - 250)
          : Math.min(innerWidth + size, ready + 250)
      let x = rest,
        lift = 0,
        facing = dir
      if (ms < 505) {
        const t = ms / 505
        x = mix(approach, ready, t)
        pose(0, Math.floor(t * 8))
      } else if (ms < 740) {
        x = ready
        pose(2, 0)
      } else if (ms < impact + 140) {
        const t = (ms - 740) / 400
        x = mix(ready, rest, t)
        lift = arc(t) * size * 0.49
        pose(2, t < 0.21 ? 1 : t < 0.5 ? 2 : t < 0.86 ? 3 : 4)
      } else if (ms < 1690) {
        pose(1, Math.min(3, Math.floor((ms - 1140) / 137)))
      } else {
        facing = -dir
        const t = clamp((ms - 1690) / 570)
        x = mix(rest, approach, t * t)
        pose(0, Math.floor((ms - 1690) / 64) % 8)
      }
      cat.style.transform = `translate(${x - size / 2}px,${y - size * 0.43 - lift}px) scaleX(${-facing})`
      if (ms < impact) return true
      if (!pinned) toss(rect)
      const age = ms - impact
      const hit = clamp(age / 250)
      spark.style.opacity = String(1 - hit)
      spark.style.transform = `translate(${contact + dir * size * 0.39 - 21}px,${y - size * 0.17 - 21}px) scale(${0.45 + hit})`
      return true
    },
  }
}
