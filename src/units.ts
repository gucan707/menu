import type { Ingredient } from './shared'

export const units = ['克', '毫升', '个', '根', '片', '勺']

// Match the units used by the server when creating the shopping list.
const measures = new Map<string, [string, number]>([
  ['克', ['mass', 1]],
  ['g', ['mass', 1]],
  ['千克', ['mass', 1000]],
  ['kg', ['mass', 1000]],
  ['公斤', ['mass', 1000]],
  ['毫升', ['volume', 1]],
  ['ml', ['volume', 1]],
  ['升', ['volume', 1000]],
  ['L', ['volume', 1000]],
])

export function convertAmount(amount: number | null, from: string, to: string) {
  if (amount === null || !from || from === to) return amount
  const a = measures.get(from)
  const b = measures.get(to)
  if (!a || !b || a[0] !== b[0]) return null
  return Number(((amount * a[1]) / b[1]).toPrecision(15))
}

export function smallUnit(unit: string) {
  const measure = measures.get(unit.trim())
  return measure ? (measure[0] === 'mass' ? '克' : '毫升') : unit.trim()
}

export function inSmallUnits(item: Ingredient): Ingredient {
  const unit = smallUnit(item.unit)
  if (unit === item.unit) return item
  return {
    ...item,
    unit,
    amount: convertAmount(item.amount, item.unit.trim(), unit),
  }
}
