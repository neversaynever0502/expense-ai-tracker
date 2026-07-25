'use client'

import { useEffect, useRef } from 'react'
import { dayOfMonth, daysOfMonth, todayKey, weekdayLabel } from '@/lib/date'

type Props = {
  /** Any date key inside the month to render. */
  month: string
  selected: string
  /** Local `YYYY-MM-DD` → expense total, used to mark days that have records. */
  dailyTotals: Record<string, number>
  onSelect: (date: string) => void
}

export default function DateStrip({ month, selected, dailyTotals, onSelect }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const days = daysOfMonth(month)
  const today = todayKey()

  // Keep the selected day visible when it changes by swipe or by month jump.
  useEffect(() => {
    const node = scrollerRef.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`)
    node?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [selected])

  return (
    <div
      ref={scrollerRef}
      className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-1 overflow-x-auto px-5"
    >
      {days.map((day) => {
        const isSelected = day === selected
        const isToday = day === today
        const isFuture = day > today
        const hasRecords = (dailyTotals[day] ?? 0) > 0

        return (
          <button
            key={day}
            type="button"
            data-date={day}
            disabled={isFuture}
            onClick={() => onSelect(day)}
            aria-current={isSelected ? 'date' : undefined}
            className={[
              'flex w-[46px] shrink-0 snap-center flex-col items-center gap-1 rounded-2xl py-2.5 transition-all',
              isSelected
                ? 'bg-foreground text-background shadow-sm'
                : isFuture
                  ? 'text-muted/35'
                  : 'text-secondary hover:bg-sunken',
            ].join(' ')}
          >
            <span className="text-[10px] leading-none opacity-70">{weekdayLabel(day)}</span>
            <span
              className={[
                'numeric text-[15px] leading-tight',
                isSelected ? 'font-semibold' : isToday ? 'font-semibold text-accent' : '',
              ].join(' ')}
            >
              {dayOfMonth(day)}
            </span>
            <span
              aria-hidden
              className={[
                'h-1 w-1 rounded-full transition-colors',
                hasRecords ? (isSelected ? 'bg-background' : 'bg-accent') : 'bg-transparent',
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}
