'use client'

import { useEffect, useRef, useState, type TouchEvent } from 'react'
import AuthScreen from '@/components/AuthScreen'
import BrandMark from '@/components/BrandMark'
import Composer from '@/components/Composer'
import DateStrip from '@/components/DateStrip'
import DayLedger from '@/components/DayLedger'
import StatsView from '@/components/StatsView'
import {
  addDays,
  addMonths,
  addYears,
  isSameMonth,
  isSameYear,
  dayRange,
  monthLabel,
  monthRange,
  todayKey,
  toDateKey,
  yearLabel,
  yearRange,
} from '@/lib/date'
import type { ExpenseRecord, SessionUser, StatsSummary } from '@/lib/types'

type Tab = 'ledger' | 'stats'
type Range = 'month' | 'year'

const SWIPE_THRESHOLD = 50

export default function Home() {
  // `undefined` while the session is still being checked, `null` when signed out.
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined)
  const [tab, setTab] = useState<Tab>('ledger')
  const [range, setRange] = useState<Range>('month')
  const [selected, setSelected] = useState(todayKey)
  const [pending, setPending] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  // Bumped after a write to force the queries to refetch.
  const [revision, setRevision] = useState(0)

  const today = todayKey()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const month = selected.slice(0, 7)
  const year = selected.slice(0, 4)

  // Results carry the key they were fetched for, so a slow response for an old
  // period can never overwrite the current one, and `loading` needs no extra state.
  // The user id is part of the key so a sign-out/sign-in never shows stale data.
  const scope = `${user?.id ?? ''}|${revision}`
  const dayKey = `${selected}|${scope}`
  const monthKey = `${month}|${scope}`
  const yearKey = `${year}|${scope}`

  const [day, setDay] = useState<{ key: string; records: ExpenseRecord[] } | null>(null)
  const [monthStats, setMonthStats] = useState<{ key: string; data: StatsSummary | null } | null>(
    null,
  )
  const [yearStats, setYearStats] = useState<{ key: string; data: StatsSummary | null } | null>(
    null,
  )

  const loadingDay = day?.key !== dayKey
  const records = day?.records ?? []

  useEffect(() => {
    let cancelled = false

    fetch('/api/auth/me')
      .then((response) => response.json() as Promise<{ user: SessionUser | null }>)
      .catch(() => ({ user: null }))
      .then((data) => {
        if (!cancelled) setUser(data.user)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!user) return

    let cancelled = false
    const { from, to } = dayRange(selected)

    fetch(`/api/expenses?from=${from}&to=${to}`)
      .then((response) => response.json() as Promise<{ expenses?: ExpenseRecord[] }>)
      .catch(() => ({ expenses: [] }))
      .then((data) => {
        if (!cancelled) setDay({ key: dayKey, records: data.expenses ?? [] })
      })

    return () => {
      cancelled = true
    }
  }, [dayKey, selected, user])

  // Always loaded: powers the month stats *and* the date strip's per-day dots.
  useEffect(() => {
    if (!user) return

    let cancelled = false
    const { from, to } = monthRange(`${month}-01`)

    fetch(
      `/api/stats?from=${from}&to=${to}&tz=${encodeURIComponent(timeZone)}&granularity=day`,
    )
      .then((response) => response.json() as Promise<StatsSummary>)
      .catch(() => null)
      .then((data) => {
        if (!cancelled) setMonthStats({ key: monthKey, data })
      })

    return () => {
      cancelled = true
    }
  }, [monthKey, month, timeZone, user])

  useEffect(() => {
    if (!user || range !== 'year') return

    let cancelled = false
    const { from, to } = yearRange(`${year}-01-01`)

    fetch(
      `/api/stats?from=${from}&to=${to}&tz=${encodeURIComponent(timeZone)}&granularity=month`,
    )
      .then((response) => response.json() as Promise<StatsSummary>)
      .catch(() => null)
      .then((data) => {
        if (!cancelled) setYearStats({ key: yearKey, data })
      })

    return () => {
      cancelled = true
    }
  }, [range, yearKey, year, timeZone, user])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const showYear = tab === 'stats' && range === 'year'
  const activeStats = showYear ? yearStats : monthStats
  const loadingStats = activeStats?.key !== (showYear ? yearKey : monthKey)
  const periodLabel = showYear ? yearLabel(selected) : monthLabel(selected)
  const atLatestPeriod = showYear ? isSameYear(selected, today) : isSameMonth(selected, today)

  function goToDay(offset: number) {
    const next = addDays(selected, offset)
    if (next > today) return
    setSelected(next)
  }

  function goToPeriod(offset: number) {
    const next = showYear ? addYears(selected, offset) : addMonths(selected, offset)
    if (next > today) return
    // Landing on the current period should land on today, not its 1st day.
    const isCurrent = showYear ? isSameYear(next, today) : isSameMonth(next, today)
    setSelected(isCurrent ? today : next)
  }

  const touchStart = useRef<{ x: number; y: number } | null>(null)

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    // Ignore mostly-vertical drags so scrolling never changes the day.
    if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return

    goToDay(deltaX < 0 ? 1 : -1)
  }

  /** Drill from a bar in the year chart into that month's breakdown. */
  function handleSelectMonth(target: string) {
    setSelected(isSameMonth(`${target}-01`, today) ? today : `${target}-01`)
    setRange('month')
  }

  async function handleRecord(text: string) {
    setPending(true)
    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, timeZone }),
      })
      const data = (await response.json()) as {
        saved?: ExpenseRecord[]
        message?: string
        error?: string
      }

      if (data.error) {
        setToast(data.error)
        return
      }
      if (!data.saved?.length) {
        setToast(data.message ?? '沒有解析到可記帳的內容')
        return
      }

      setToast(`已記錄 ${data.saved.length} 筆`)

      // Jump to the day the AI dated the first record to, so it is visible.
      const first = data.saved[0].occurredAt
      setSelected(first ? toDateKey(new Date(first)) : today)
      setRevision((current) => current + 1)
    } catch {
      setToast('無法連線到伺服器')
    } finally {
      setPending(false)
    }
  }

  async function handleDelete(id: string) {
    // Drop it from the list right away; the refetch below reconciles the totals.
    setDay((current) =>
      current ? { ...current, records: current.records.filter((r) => r._id !== id) } : current,
    )
    try {
      await fetch(`/api/expenses?id=${id}`, { method: 'DELETE' })
    } catch {
      setToast('刪除失敗')
    } finally {
      setRevision((current) => current + 1)
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    setDay(null)
    setMonthStats(null)
    setYearStats(null)
    setSelected(today)
    setTab('ledger')
  }

  const dailyTotals = Object.fromEntries(
    (monthStats?.data?.buckets ?? []).map((bucket) => [bucket.key, bucket.total]),
  )

  if (user === undefined) {
    return <div className="min-h-dvh" />
  }

  if (user === null) {
    return <AuthScreen onSignedIn={setUser} />
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2 pb-2.5">
          <BrandMark className="h-7 w-7" />
          <span className="truncate text-[13px] font-semibold tracking-tight">
            Kai 的 AI 家庭記帳本
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-2 text-xs text-muted">
            <span className="max-w-24 truncate">{user.name}</span>
            {user.role === 'admin' && (
              <span className="rounded-full bg-sunken px-1.5 py-0.5 text-[10px] text-secondary">
                admin
              </span>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full px-2 py-1 transition-colors hover:bg-sunken hover:text-foreground"
            >
              登出
            </button>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goToPeriod(-1)}
              aria-label={showYear ? '上一年' : '上個月'}
              className="rounded-full px-2 py-1 text-muted transition-colors hover:bg-sunken hover:text-foreground"
            >
              ‹
            </button>
            <span className="numeric min-w-[104px] text-center text-sm font-medium">
              {periodLabel}
            </span>
            <button
              type="button"
              onClick={() => goToPeriod(1)}
              disabled={atLatestPeriod}
              aria-label={showYear ? '下一年' : '下個月'}
              className="rounded-full px-2 py-1 text-muted transition-colors hover:bg-sunken hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
            >
              ›
            </button>
          </div>

          <div className="flex rounded-full bg-sunken p-1 text-xs">
            {(
              [
                ['ledger', '帳本'],
                ['stats', '統計'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                aria-pressed={tab === value}
                className={[
                  'rounded-full px-3.5 py-1.5 transition-all',
                  tab === value
                    ? 'bg-surface font-medium shadow-sm'
                    : 'text-secondary hover:text-foreground',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'ledger' ? (
          <div className="mt-2">
            <DateStrip
              month={selected}
              selected={selected}
              dailyTotals={dailyTotals}
              onSelect={setSelected}
            />
          </div>
        ) : (
          <div className="mt-2.5 flex rounded-full bg-sunken p-1 text-xs">
            {(
              [
                ['month', '月統計'],
                ['year', '年統計'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setRange(value)}
                aria-pressed={range === value}
                className={[
                  'flex-1 rounded-full py-1.5 transition-all',
                  range === value
                    ? 'bg-surface font-medium shadow-sm'
                    : 'text-secondary hover:text-foreground',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main
        onTouchStart={tab === 'ledger' ? handleTouchStart : undefined}
        onTouchEnd={tab === 'ledger' ? handleTouchEnd : undefined}
        className="flex-1 px-5 py-5"
      >
        {tab === 'ledger' ? (
          <DayLedger
            records={records}
            loading={loadingDay}
            currentUserId={user.id}
            onDelete={handleDelete}
          />
        ) : (
          <StatsView
            stats={activeStats?.data ?? null}
            loading={loadingStats}
            range={range}
            period={selected}
            periodLabel={periodLabel}
            onSelectMonth={handleSelectMonth}
          />
        )}
      </main>

      {toast && (
        <div className="pointer-events-none sticky bottom-24 z-20 flex justify-center px-4">
          <p className="rounded-full bg-foreground px-4 py-2.5 text-xs text-background shadow-lg">
            {toast}
          </p>
        </div>
      )}

      {tab === 'ledger' && <Composer onSubmit={handleRecord} pending={pending} />}
    </div>
  )
}
