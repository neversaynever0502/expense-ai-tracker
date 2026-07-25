export type UserRole = 'user' | 'admin'

/** The subset of the user that lives in the session cookie and reaches the client. */
export type SessionUser = {
  id: string
  email: string
  name: string
  role: UserRole
}

export type Granularity = 'day' | 'month'

export type StatsSummary = {
  totalExpense: number
  totalIncome: number
  count: number
  byCategory: { category: string; total: number; count: number }[]
  /** Who spent what — this is a shared ledger. */
  byUser: { userId: string; name: string; total: number; count: number }[]
  /**
   * Expense totals per time bucket, in the caller's timezone. Keys are
   * `YYYY-MM-DD` at day granularity and `YYYY-MM` at month granularity.
   */
  buckets: { key: string; total: number }[]
}

export type ExpenseRecord = {
  _id: string
  type: 'expense' | 'income'
  amount: number
  currency: string
  category: string
  description: string
  merchant: string | null
  occurredAt: string | null
  note: string | null
  rawText: string
  userId: string
  /** Resolved on read from `userId`; null only if that account was deleted. */
  userName: string | null
}
