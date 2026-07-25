'use client'

import { useState, type SubmitEvent } from 'react'
import BrandMark from '@/components/BrandMark'
import type { SessionUser } from '@/lib/types'

type Mode = 'login' | 'register'

const FEATURES = [
  {
    title: '一句話記帳',
    body: '「午餐便當 120、看電影 350」— 打完送出，AI 拆成一筆一筆並自動分類。',
  },
  {
    title: '一本帳，全家一起記',
    body: '全家共用同一本帳簿，每筆都標記是誰記的，誰花了多少一目瞭然。',
  },
  {
    title: '看得懂的統計',
    body: '每日、每月、整年的花費走勢，依項目與成員拆解。',
  },
]

/** A static preview of what the app does — the landing page's hero visual. */
function DemoCard() {
  const rows = [
    { name: '午餐 便當', category: '飲食', who: '阿明', amount: '120' },
    { name: '看電影', category: '娛樂', who: '小美', amount: '350' },
    { name: '咖啡', category: '飲食', who: '阿明', amount: '85' },
  ]

  return (
    <div className="rounded-3xl border border-border bg-surface p-5 shadow-lg">
      <div className="flex items-center gap-2 rounded-full border border-border bg-sunken px-4 py-2.5 text-sm text-secondary">
        <span className="truncate">午餐便當 120、看電影 350、咖啡 85</span>
        <span className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor">
            <path d="M4 12h15M13 6l6 6-6 6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>

      <div className="my-4 flex items-center gap-2 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        AI 解析出 3 筆
        <span className="h-px flex-1 bg-border" />
      </div>

      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.name}
            className="flex items-center gap-3 rounded-2xl border border-border px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">{row.name}</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                <span className="rounded-full bg-sunken px-2 py-0.5 text-secondary">
                  {row.category}
                </span>
                {row.who}
              </p>
            </div>
            <span className="numeric shrink-0 text-[15px]">−{row.amount}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function AuthScreen({ onSignedIn }: { onSignedIn: (user: SessionUser) => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setError(null)
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'register' ? { email, password, name, inviteCode } : { email, password },
        ),
      })
      const data = (await response.json()) as { user?: SessionUser; error?: string }

      if (!response.ok || !data.user) {
        setError(data.error ?? '發生錯誤，請稍後再試')
        return
      }
      onSignedIn(data.user)
    } catch {
      setError('無法連線到伺服器')
    } finally {
      setPending(false)
    }
  }

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
  }

  const inputClass =
    'w-full rounded-xl border border-border bg-surface px-4 py-3 text-[15px] outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent-soft'

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2.5 px-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <BrandMark className="h-8 w-8" />
        <span className="text-[15px] font-semibold tracking-tight">Kai 的 AI 家庭記帳本</span>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-14 px-6 py-14 lg:grid-cols-[1.05fr_minmax(380px,0.95fr)] lg:items-start lg:gap-20 lg:py-24">
        <section className="space-y-10">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-secondary shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              家庭共同記帳
            </span>
            <h1 className="text-[2.5rem] font-semibold leading-[1.12] tracking-tight sm:text-[3.25rem]">
              用說的記帳，
              <br />
              剩下的交給 AI。
            </h1>
            <p className="max-w-md text-[17px] leading-relaxed text-secondary">
              不用選分類、不用填欄位。把花了什麼打成一句話，AI 幫你拆成明細、分好類別、算好統計。
            </p>
          </div>

          <dl className="grid gap-6 sm:grid-cols-3 lg:gap-8">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="space-y-1.5">
                <dt className="text-sm font-medium">{feature.title}</dt>
                <dd className="text-[13px] leading-relaxed text-muted">{feature.body}</dd>
              </div>
            ))}
          </dl>

          <div className="hidden lg:block">
            <DemoCard />
          </div>
        </section>

        <section id="auth" className="lg:sticky lg:top-14">
          <div className="rounded-3xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="mb-6 space-y-1">
              <h2 className="text-xl font-semibold tracking-tight">
                {mode === 'login' ? '歡迎回來' : '建立帳號'}
              </h2>
              <p className="text-sm text-muted">
                {mode === 'login' ? '登入後繼續家裡的帳本' : '需要邀請驗證碼才能加入'}
              </p>
            </div>

            <div className="mb-5 flex rounded-full bg-sunken p-1 text-[13px]">
              {(
                [
                  ['login', '登入'],
                  ['register', '註冊'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => switchMode(value)}
                  aria-pressed={mode === value}
                  className={[
                    'flex-1 rounded-full py-2 transition-all',
                    mode === value
                      ? 'bg-surface font-medium shadow-sm'
                      : 'text-secondary hover:text-foreground',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="名稱"
                  autoComplete="name"
                  required
                  className={inputClass}
                />
              )}
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                inputMode="email"
                placeholder="Email"
                autoComplete="email"
                required
                className={inputClass}
              />
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                placeholder={mode === 'register' ? '密碼（至少 8 個字元）' : '密碼'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'register' ? 8 : undefined}
                className={inputClass}
              />
              {mode === 'register' && (
                <input
                  value={inviteCode}
                  onChange={(event) => setInviteCode(event.target.value)}
                  placeholder="邀請驗證碼"
                  autoComplete="off"
                  required
                  className={inputClass}
                />
              )}

              {error && (
                <p className="rounded-xl border border-danger/25 bg-danger/8 px-4 py-2.5 text-sm text-danger">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-xl bg-foreground py-3.5 text-[15px] font-medium text-background shadow-sm transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {pending ? '處理中…' : mode === 'login' ? '登入' : '建立帳號'}
              </button>
            </form>
          </div>

          <div className="mt-8 lg:hidden">
            <DemoCard />
          </div>
        </section>
      </div>

      <footer className="mx-auto w-full max-w-6xl px-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-xs text-muted">
        Kai 的 AI 家庭記帳本 — 用一句話記帳的家庭共同帳簿
      </footer>
    </div>
  )
}
