'use client'

import { useState, type SubmitEvent } from 'react'

type Props = {
  onSubmit: (text: string) => Promise<void>
  pending: boolean
}

export default function Composer({ onSubmit, pending }: Props) {
  const [text, setText] = useState('')

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = text.trim()
    if (!value || pending) return

    await onSubmit(value)
    setText('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="sticky bottom-0 border-t border-border bg-background/90 px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md"
    >
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          enterKeyHint="send"
          placeholder="午餐便當 120、看電影 350…"
          className="min-w-0 flex-1 rounded-full border border-border bg-surface px-4 py-3 text-[15px] shadow-sm outline-none transition-all placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent-soft"
        />
        <button
          type="submit"
          disabled={pending || !text.trim()}
          aria-label="分析並記帳"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background shadow-sm transition-all hover:opacity-90 disabled:opacity-25 disabled:shadow-none"
        >
          {pending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor">
              <path
                d="M4 12h15M13 6l6 6-6 6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </form>
  )
}
