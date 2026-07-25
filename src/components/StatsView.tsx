'use client'

import { formatAmount, monthsOfYear, todayKey } from '@/lib/date'
import type { StatsSummary } from '@/lib/types'

type Props = {
  stats: StatsSummary | null
  loading: boolean
  range: 'month' | 'year'
  /** Any date key inside the period being shown. */
  period: string
  periodLabel: string
  onSelectMonth: (month: string) => void
}

/** A labelled horizontal bar. `scale` is the largest value in the group. */
function BarRow({
  label,
  sublabel,
  value,
  scale,
  share,
  onClick,
}: {
  label: string
  sublabel?: string
  value: number
  scale: number
  share?: number
  onClick?: () => void
}) {
  const content = (
    <>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>
          {label}
          {sublabel && <span className="ml-1.5 text-xs text-muted">{sublabel}</span>}
        </span>
        <span className="numeric font-medium">
          {formatAmount(value)}
          {share !== undefined && (
            <span className="ml-2 text-xs font-normal text-muted">
              {Math.round(share * 100)}%
            </span>
          )}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[4px] bg-sunken">
        <div
          className="h-full rounded-[4px] bg-accent transition-[width] duration-500"
          style={{ width: `${scale > 0 ? (value / scale) * 100 : 0}%` }}
        />
      </div>
    </>
  )

  if (!onClick) return <div className="px-1">{content}</div>

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-lg px-1 py-1 text-left transition-colors hover:bg-sunken/60"
    >
      {content}
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="mb-4 px-1 text-xs font-medium tracking-wide text-muted">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export default function StatsView({
  stats,
  loading,
  range,
  period,
  periodLabel,
  onSelectMonth,
}: Props) {
  if (loading || !stats) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-3xl bg-sunken" />
        <div className="h-60 animate-pulse rounded-3xl bg-sunken" />
      </div>
    )
  }

  if (stats.count === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-24 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunken text-muted">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor">
            <path d="M6 18V10M12 18V6M18 18v-5" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <p className="text-sm text-secondary">{periodLabel}還沒有任何紀錄</p>
      </div>
    )
  }

  const totals = new Map(stats.buckets.map((bucket) => [bucket.key, bucket.total]))
  const today = todayKey()

  // Early in the current year, empty future months are noise — stop at this month.
  const months = monthsOfYear(period).filter(
    (month) => month <= today.slice(0, 7) || period.slice(0, 4) < today.slice(0, 4),
  )
  const monthsWithData = months.filter((month) => (totals.get(month) ?? 0) > 0)
  const monthScale = Math.max(0, ...months.map((month) => totals.get(month) ?? 0))
  const average = monthsWithData.length > 0 ? stats.totalExpense / monthsWithData.length : 0

  const categoryScale = stats.byCategory[0]?.total ?? 0

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-border bg-surface px-6 py-6 shadow-sm">
        <p className="text-xs text-muted">{periodLabel}支出</p>
        <p className="numeric mt-1.5 text-[46px] font-semibold leading-none">
          {formatAmount(stats.totalExpense)}
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-border pt-4 text-xs">
          <div>
            <dt className="text-muted">收入</dt>
            <dd className="numeric mt-1 text-sm font-medium text-income">
              {formatAmount(stats.totalIncome)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">結餘</dt>
            <dd className="numeric mt-1 text-sm font-medium">
              {formatAmount(stats.totalIncome - stats.totalExpense)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{range === 'year' ? '月均支出' : '筆數'}</dt>
            <dd className="numeric mt-1 text-sm font-medium">
              {range === 'year' ? formatAmount(average) : stats.count}
            </dd>
          </div>
        </dl>
      </section>

      {range === 'year' && (
        <Section title="各月花費（點選可看該月明細）">
          {months.map((month) => (
            <BarRow
              key={month}
              label={`${Number(month.slice(5, 7))} 月`}
              value={totals.get(month) ?? 0}
              scale={monthScale}
              onClick={() => onSelectMonth(month)}
            />
          ))}
        </Section>
      )}

      {stats.byUser.length > 0 && (
        <Section title="各成員花費">
          {stats.byUser.map((row) => (
            <BarRow
              key={row.userId}
              label={row.name}
              sublabel={`${row.count} 筆`}
              value={row.total}
              scale={stats.byUser[0]?.total ?? 0}
              share={stats.totalExpense > 0 ? row.total / stats.totalExpense : 0}
            />
          ))}
        </Section>
      )}

      <Section title="各項目花費">
        {stats.byCategory.map((row) => (
          <BarRow
            key={row.category}
            label={row.category}
            sublabel={`${row.count} 筆`}
            value={row.total}
            scale={categoryScale}
            share={stats.totalExpense > 0 ? row.total / stats.totalExpense : 0}
          />
        ))}
      </Section>
    </div>
  )
}
