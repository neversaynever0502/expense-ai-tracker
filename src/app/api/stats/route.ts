import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongoose'
import { ExpenseModel } from '@/models/Expense'
import { UserModel } from '@/models/User'
import type { Granularity, StatsSummary } from '@/lib/types'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: '請先登入' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const timeZone = searchParams.get('tz') || 'UTC'
  const granularity: Granularity = searchParams.get('granularity') === 'month' ? 'month' : 'day'

  if (!from || !to) {
    return NextResponse.json({ error: '請提供 from 與 to' }, { status: 400 })
  }

  // Shared ledger: the totals cover everyone, broken down per member below.
  const match = { occurredAt: { $gte: new Date(from), $lt: new Date(to) } }
  const bucketFormat = granularity === 'month' ? '%Y-%m' : '%Y-%m-%d'

  try {
    await connectToDatabase()

    const [byCategory, totals, buckets, byUserRaw] = await Promise.all([
      ExpenseModel.aggregate<{ category: string; total: number; count: number }>([
        { $match: { ...match, type: 'expense' } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $project: { _id: 0, category: '$_id', total: 1, count: 1 } },
        { $sort: { total: -1 } },
      ]),
      ExpenseModel.aggregate<{ type: string; total: number; count: number }>([
        { $match: match },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $project: { _id: 0, type: '$_id', total: 1, count: 1 } },
      ]),
      ExpenseModel.aggregate<{ key: string; total: number }>([
        { $match: { ...match, type: 'expense' } },
        {
          $group: {
            _id: {
              $dateToString: { date: '$occurredAt', format: bucketFormat, timezone: timeZone },
            },
            total: { $sum: '$amount' },
          },
        },
        { $project: { _id: 0, key: '$_id', total: 1 } },
        { $sort: { key: 1 } },
      ]),
      ExpenseModel.aggregate<{ userId: string; total: number; count: number }>([
        { $match: { ...match, type: 'expense' } },
        { $group: { _id: '$userId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $project: { _id: 0, userId: '$_id', total: 1, count: 1 } },
        { $sort: { total: -1 } },
      ]),
    ])

    const members = await UserModel.find({ _id: { $in: byUserRaw.map((row) => row.userId) } })
      .select('name')
      .lean()
    const nameById = new Map(members.map((member) => [member._id.toString(), member.name]))

    const byUser = byUserRaw.map((row) => ({
      userId: row.userId,
      name: nameById.get(row.userId) ?? '已刪除的成員',
      total: row.total,
      count: row.count,
    }))

    const expense = totals.find((row) => row.type === 'expense')
    const income = totals.find((row) => row.type === 'income')

    const stats: StatsSummary = {
      totalExpense: expense?.total ?? 0,
      totalIncome: income?.total ?? 0,
      count: totals.reduce((sum, row) => sum + row.count, 0),
      byCategory,
      byUser,
      buckets,
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error('[stats] Aggregation failed:', error)
    return NextResponse.json({ error: '統計失敗' }, { status: 500 })
  }
}
