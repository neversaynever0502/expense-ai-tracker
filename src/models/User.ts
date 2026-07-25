import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose'

import type { UserRole } from '@/lib/types'

export const USER_ROLES: readonly UserRole[] = ['user', 'admin']

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // bcrypt hash — never the plaintext, and never returned by default.
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: USER_ROLES, default: 'user' },
  },
  { timestamps: true },
)

export type User = InferSchemaType<typeof UserSchema>

export const UserModel: Model<User> =
  (mongoose.models.User as Model<User>) ?? mongoose.model<User>('User', UserSchema)
