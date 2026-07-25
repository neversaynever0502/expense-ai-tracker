import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongoose'
import { analyzeExpenseText, OPENAI_MODEL } from '@/lib/openai'
import { ExpenseModel } from '@/models/Expense'
import { UserModel } from '@/models/User'

const unauthorized = () => NextResponse.json({ error: '請先登入' }, { status: 401 })

/**
 * Attaches each record's author name. Resolved on read rather than denormalized
 * onto the record, so a rename shows up everywhere immediately.
 */
async function withUserNames<T extends { userId: string }>(records: T[]) {
  const ids = [...new Set(records.map((record) => record.userId))]
  if (ids.length === 0) return []

  const users = await UserModel.find({ _id: { $in: ids } })
    .select('name')
    .lean()
  const nameById = new Map(users.map((user) => [user._id.toString(), user.name]))

  return records.map((record) => ({
    ...record,
    userName: nameById.get(record.userId) ?? null,
  }))
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return unauthorized()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '請求內容必須是 JSON' }, { status: 400 })
  }

  const { text, timeZone } = (body ?? {}) as { text?: unknown; timeZone?: unknown }
  if (typeof text !== 'string' || text.trim().length === 0) {
    return NextResponse.json({ error: '請提供 text 欄位' }, { status: 400 })
  }

  let analysis
  try {
    analysis = await analyzeExpenseText(
      text.trim(),
      typeof timeZone === 'string' ? timeZone : 'UTC',
    )
  } catch (error) {
    console.error('[expenses] OpenAI analysis failed:', error)
    return NextResponse.json({ error: 'AI 分析失敗，請稍後再試' }, { status: 502 })
  }

  if (analysis.items.length === 0) {
    return NextResponse.json(
      { analysis, saved: [], message: '沒有解析到可記帳的內容' },
      { status: 200 },
    )
  }

  try {
    await connectToDatabase()
    const saved = await ExpenseModel.insertMany(
      analysis.items.map((item) => ({
        ...item,
        // A ledger is browsed by date, so every record needs one. When the text
        // gives no time, the moment it was recorded is the honest fallback.
        occurredAt: item.occurredAt ? new Date(item.occurredAt) : new Date(),
        rawText: text.trim(),
        model: OPENAI_MODEL,
        userId: session.id,
      })),
    )

    return NextResponse.json({ analysis, saved }, { status: 201 })
  } catch (error) {
    console.error('[expenses] Database write failed:', error)
    // The analysis succeeded, so hand it back rather than losing it.
    return NextResponse.json(
      { analysis, saved: [], error: '寫入資料庫失敗' },
      { status: 500 },
    )
  }
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return unauthorized()

  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  // This is a shared ledger — everyone sees every record, labelled by who added it.
  const filter = from && to ? { occurredAt: { $gte: new Date(from), $lt: new Date(to) } } : {}

  try {
    await connectToDatabase()
    const expenses = await ExpenseModel.find(filter)
      .sort({ occurredAt: 1, createdAt: 1 })
      .limit(200)
      .lean()

    return NextResponse.json({ expenses: await withUserNames(expenses) })
  } catch (error) {
    console.error('[expenses] Database read failed:', error)
    return NextResponse.json({ error: '讀取資料庫失敗' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const session = await getSession()
  if (!session) return unauthorized()

  const id = new URL(request.url).searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: '請提供 id' }, { status: 400 })
  }

  try {
    await connectToDatabase()
    // Scoped by userId so one user can never delete another's record.
    const deleted = await ExpenseModel.findOneAndDelete({ _id: id, userId: session.id }).lean()
    if (!deleted) {
      return NextResponse.json({ error: '找不到這筆紀錄' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[expenses] Delete failed:', error)
    return NextResponse.json({ error: '刪除失敗' }, { status: 500 })
  }
}
