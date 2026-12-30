import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, Palette } from 'lucide-react'
import { Sheet } from './shared'

const skins = [
  ['classic', '极简原版', '黑白细线 · 精选横栏'],
  ['draft', '轻细左轴', '菱形分类 · 方格清单'],
  ['pop', '底部中控', '双列大图 · 彩色点阵'],
] as const
type Skin = (typeof skins)[number][0]
const kitchen = location.pathname === '/admin'
const key = kitchen ? 'bear-skin-kitchen' : 'bear-skin-menu'
function parse(value: string | null): Skin {
  return skins.find(([id]) => id === value)?.[0] ?? 'classic'
}
function readSkin(): Skin {
  try {
    return parse(localStorage.getItem(key))
  } catch {
    return 'classic'
  }
}
const Context = createContext<{ skin: Skin; choose: (id: Skin) => void }>({
  skin: 'classic',
  choose: () => {},
})
export const useSkin = () => useContext(Context).skin

export function SkinProvider({
  children,
  say,
}: {
  children: ReactNode
  say: (s: string) => void
}) {
  const [skin, setSkin] = useState(readSkin)
  useLayoutEffect(() => {
    document.documentElement.dataset.skin = skin
  }, [skin])
  useLayoutEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === key || e.key === null) setSkin(readSkin())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function choose(id: Skin) {
    setSkin(id)
    try {
      localStorage.setItem(key, id)
    } catch {
      say('浏览器无法保存偏好，皮肤仅本次有效')
    }
  }
  return (
    <Context.Provider value={{ skin, choose }}>{children}</Context.Provider>
  )
}

export function SkinPicker() {
  const [open, setOpen] = useState(false)
  const { skin, choose } = useContext(Context)
  return (
    <>
      <button
        type="button"
        className="skin-trigger"
        aria-label="切换皮肤"
        title="切换皮肤"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Palette size={17} />
      </button>
      {open &&
        createPortal(
          <Sheet title="切换皮肤" close={() => setOpen(false)}>
            <div className="body skin-list">
              {skins.map(([id, title, desc]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={skin === id}
                  onClick={() => {
                    choose(id)
                    setOpen(false)
                  }}
                >
                  <span
                    aria-hidden="true"
                    className={'skin-sample sample-' + id}
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>
                    {title}
                    <small>{desc}</small>
                  </span>
                  {skin === id && <Check size={16} />}
                </button>
              ))}
              <p>
                仅保存在这个浏览器，{kitchen ? '厨房' : '菜单'}和
                {kitchen ? '菜单' : '厨房'}可分别设置。
              </p>
            </div>
          </Sheet>,
          document.body,
        )}
    </>
  )
}
