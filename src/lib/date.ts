// All helpers work in the browser's local timezone. A "date key" is `YYYY-MM-DD`.

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key: string, amount: number): string {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + amount)
  return toDateKey(date)
}

export function addMonths(key: string, amount: number): string {
  const date = fromDateKey(key)
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + amount, 1))
}

/** Local midnight → next local midnight, as instants the API can query on. */
export function dayRange(key: string): { from: string; to: string } {
  const start = fromDateKey(key)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { from: start.toISOString(), to: end.toISOString() }
}

export function monthRange(key: string): { from: string; to: string } {
  const date = fromDateKey(key)
  const start = new Date(date.getFullYear(), date.getMonth(), 1)
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1)
  return { from: start.toISOString(), to: end.toISOString() }
}

export function addYears(key: string, amount: number): string {
  const date = fromDateKey(key)
  return toDateKey(new Date(date.getFullYear() + amount, date.getMonth(), 1))
}

export function yearRange(key: string): { from: string; to: string } {
  const year = fromDateKey(key).getFullYear()
  return {
    from: new Date(year, 0, 1).toISOString(),
    to: new Date(year + 1, 0, 1).toISOString(),
  }
}

/** `['2026-01', … '2026-12']` — the buckets a year chart plots. */
export function monthsOfYear(key: string): string[] {
  const year = fromDateKey(key).getFullYear()
  return Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`)
}

export function daysOfMonth(key: string): string[] {
  const date = fromDateKey(key)
  const year = date.getFullYear()
  const month = date.getMonth()
  const count = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => toDateKey(new Date(year, month, index + 1)))
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function weekdayLabel(key: string): string {
  return WEEKDAYS[fromDateKey(key).getDay()]
}

export function dayOfMonth(key: string): number {
  return fromDateKey(key).getDate()
}

export function monthLabel(key: string): string {
  const date = fromDateKey(key)
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`
}

export function yearLabel(key: string): string {
  return `${fromDateKey(key).getFullYear()} 年`
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

export function isSameYear(a: string, b: string): boolean {
  return a.slice(0, 4) === b.slice(0, 4)
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function formatAmount(value: number): string {
  return value.toLocaleString('zh-TW', { maximumFractionDigits: 0 })
}
