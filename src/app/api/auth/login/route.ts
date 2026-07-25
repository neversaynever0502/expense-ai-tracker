import { NextResponse } from 'next/server'
import { createSession, verifyPassword, type SessionUser } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongoose'
import { UserModel } from '@/models/User'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '請求內容必須是 JSON' }, { status: 400 })
  }

  const { email, password } = (body ?? {}) as Record<string, unknown>
  if (typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: '請輸入 Email 與密碼' }, { status: 400 })
  }

  try {
    await connectToDatabase()

    // passwordHash is `select: false`, so ask for it explicitly.
    const found = await UserModel.findOne({ email: email.trim().toLowerCase() }).select(
      '+passwordHash',
    )

    // Same message either way — don't reveal which emails are registered.
    const invalid = NextResponse.json({ error: 'Email 或密碼不正確' }, { status: 401 })
    if (!found) return invalid
    if (!(await verifyPassword(password, found.passwordHash))) return invalid

    const user: SessionUser = {
      id: found._id.toString(),
      email: found.email,
      name: found.name,
      role: found.role,
    }
    await createSession(user)

    return NextResponse.json({ user })
  } catch (error) {
    console.error('[auth] Login failed:', error)
    return NextResponse.json({ error: '登入失敗，請稍後再試' }, { status: 500 })
  }
}
