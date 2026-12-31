import { Progress } from './Feedback'
import { useState } from 'react'
import { Upload, X } from 'lucide-react'
import { api, Sheet, type Dashboard, type Dish, type Option } from './shared'
import { Art } from './Art'
import { IngredientPicker } from './Ingredients'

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

type DishEditorProps = {
  initial: Dish
  dash: Dashboard
  save: (url: string, data: unknown) => Promise<unknown>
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
      signal: AbortSignal.timeout(90000),
    })
    if (!result.ok) throw Error('图片上传失败，请检查存储配置')
  }
  return api<{ image: string; url: string }>(
    'admin/images/' + t.name,
    t.url ? {} : blob,
  )
}

export function DishEditor({
  initial,
  dash,
  save,
  busy,
  close,
  error,
}: DishEditorProps) {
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
      busy={busy}
      dirty={
        pendingBatch ||
        uploading ||
        JSON.stringify(d) !== JSON.stringify(initial)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (busy || uploading || pendingBatch) return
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
        <div className="body dish-editor" inert={busy}>
          <div className="line dish-photo">
            <div className="mini big">
              <Art {...d} />
            </div>
            <small className="grow">
              {dash.tos ? '上传至 TOS' : '保存在本机'}
            </small>
            <label className="soft">
              {uploading ? (
                <Progress>上传中</Progress>
              ) : (
                <>
                  <Upload />
                  更换图片
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  e.currentTarget.value = ''
                  start(true)
                  fail('')
                  try {
                    change(await upload(file))
                  } catch (e) {
                    fail(
                      (e as Error).name === 'TimeoutError'
                        ? '上传超时，请重新选择图片。'
                        : e instanceof TypeError
                          ? '图片上传失败，请检查网络。'
                          : (e as Error).message,
                    )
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
                aria-label="移除菜品图片"
                disabled={uploading}
                onClick={() => change({ image: '', url: '' })}
              >
                <X />
              </button>
            )}
          </div>
          {imageError && <p role="alert">{imageError}</p>}
          <div className="dish-basics">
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
          </div>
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
            {busy ? (
              <Progress>保存中</Progress>
            ) : uploading ? (
              '等待图片上传'
            ) : (
              '保存菜品'
            )}
          </button>
        </footer>
      </form>
    </Sheet>
  )
}
