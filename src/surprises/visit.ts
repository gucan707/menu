import type { PinPhoto } from './motion'
import { crawl } from './roach'
import { pounce } from './pounce'
import './visit.css'

export async function visit(
  kind: 'doupi' | 'roach',
  signal: AbortSignal,
  pin: PinPhoto,
) {
  const layer = document.createElement('div')
  layer.className = 'menu-visitor'
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  const scene =
    kind === 'doupi' ? await pounce(layer, signal, pin) : crawl(layer)
  if (!scene || signal.aborted) return
  await new Promise<void>((resolve) => {
    let frame: number
    const start = performance.now()
    function finish() {
      cancelAnimationFrame(frame)
      signal.removeEventListener('abort', finish)
      window.removeEventListener('resize', finish)
      layer.remove()
      resolve()
    }
    function animate(time: number) {
      if (
        document.hidden ||
        document.querySelector('dialog[open], input:focus, textarea:focus') ||
        !scene?.draw(Math.max(0, time - start))
      ) {
        finish()
        return
      }
      frame = requestAnimationFrame(animate)
    }
    signal.addEventListener('abort', finish, { once: true })
    window.addEventListener('resize', finish, { once: true })
    document.body.append(layer)
    frame = requestAnimationFrame(animate)
  })
}
