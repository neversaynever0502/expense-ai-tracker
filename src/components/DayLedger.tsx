'use client'

import { formatAmount } from '@/lib/date'
import type { ExpenseRecord } from '@/lib/types'

type Props = {
  records: ExpenseRecord[]
  loading: boolean
  /** Only the person who added a record may remove it. */
  currentUserId: string
  onDelete: (id: string) => void
}

function timeLabel(occurredAt: string | null): string {
  if (!occurredAt) return ''
  return new Date(occurredAt).toLocaleTimeString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export default function DayLedger({ records, loading, currentUserId, onDelete }: Props) {
  if (loading) {
    return (
      <div className="space-y-2.5">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-[68px] animate-pulse rounded-2xl bg-sunken" />
        ))}
      </div>
    )
  }

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-24 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunken text-muted">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor">
            <path d="M5 8h14M5 13h14M5 18h8" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <p className="text-sm text-secondary">這天還沒有紀錄</p>
        <p className="text-xs text-muted">左右滑動可以切換日期</p>
      </div>
    )
  }

  const expenseTotal = records
    .filter((record) => record.type === 'expense')
    .reduce((sum, record) => sum + record.amount, 0)
  const incomeTotal = records
    .filter((record) => record.type === 'income')
    .reduce((sum, record) => sum + record.amount, 0)

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between px-1">
        <span className="text-xs text-muted">當日支出</span>
        <div className="flex items-baseline gap-3">
          {incomeTotal > 0 && (
            <span className="numeric text-xs text-income">收入 {formatAmount(incomeTotal)}</span>
          )}
          <span className="numeric text-xl font-semibold">{formatAmount(expenseTotal)}</span>
        </div>
      </div>

      <ul className="space-y-2">
        {records.map((record) => (
          <li
            key={record._id}
            className="group flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">{record.description}</p>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                <span className="rounded-full bg-sunken px-2 py-0.5 text-secondary">
                  {record.category}
                </span>
                <span className="truncate">
                  {record.userName ?? '已刪除的成員'}
                  {record.userId === currentUserId && ' (你)'}
                </span>
                <span className="numeric ml-auto shrink-0">{timeLabel(record.occurredAt)}</span>
              </div>
            </div>

            <span
              className={[
                'numeric shrink-0 text-[15px] font-medium',
                record.type === 'income' ? 'text-income' : '',
              ].join(' ')}
            >
              {record.type === 'income' ? '+' : '−'}
              {formatAmount(record.amount)}
            </span>

            {record.userId === currentUserId && (
              <button
                type="button"
                onClick={() => onDelete(record._id)}
                aria-label={`刪除 ${record.description}`}
                className="-mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted/45 transition-colors hover:bg-sunken hover:text-danger"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor">
                  <path d="M6 6l12 12M18 6L6 18" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
