import { NextResponse } from 'next/server'
import { createSession, hashPassword, type SessionUser } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongoose'
import { UserModel } from '@/models/User'

// Gate on a shared invite code so the ledger stays among people you invited.
const INVITE_CODE = process.env.INVITE_CODE ?? 'coding'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '請求內容必須是 JSON' }, { status: 400 })
  }

  const { email, password, name, inviteCode } = (body ?? {}) as Record<string, unknown>

  if (typeof inviteCode !== 'string' || inviteCode.trim() !== INVITE_CODE) {
    return NextResponse.json({ error: '驗證碼不正確' }, { status: 403 })
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return NextResponse.json({ error: '請輸入有效的 Email' }, { status: 400 })
  }
  if (typeof password !== 'string' || password.length < 8) {
    return NextResponse.json({ error: '密碼至少需要 8 個字元' }, { status: 400 })
  }
  if (typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: '請輸入名稱' }, { status: 400 })
  }

  const normalizedEmail = email.trim().toLowerCase()

  try {
    await connectToDatabase()

    if (await UserModel.exists({ email: normalizedEmail })) {
      return NextResponse.json({ error: '這個 Email 已經註冊過了' }, { status: 409 })
    }

    const created = await UserModel.create({
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      name: name.trim(),
      role: 'user',
    })

    const user: SessionUser = {
      id: created._id.toString(),
      email: created.email,
      name: created.name,
      role: created.role,
    }
    await createSession(user)

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    // A racing duplicate slips past the check above and trips the unique index.
    if (error instanceof Error && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: '這個 Email 已經註冊過了' }, { status: 409 })
    }
    console.error('[auth] Registration failed:', error)
    return NextResponse.json({ error: '註冊失敗，請稍後再試' }, { status: 500 })
  }
}
