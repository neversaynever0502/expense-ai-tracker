import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose'

export const EXPENSE_CATEGORIES = [
  '飲食',
  '交通',
  '購物',
  '居住',
  '娛樂',
  '醫療',
  '教育',
  '人情',
  '其他',
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

const ExpenseSchema = new Schema(
  {
    // Who recorded this. The ledger is shared, but every entry has an author.
    userId: { type: String, required: true, index: true },

    // What the user actually typed, kept so we can re-analyze or audit later.
    rawText: { type: String, required: true },

    type: { type: String, enum: ['expense', 'income'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'TWD' },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    description: { type: String, required: true },
    merchant: { type: String, default: null },
    occurredAt: { type: Date, default: null },
    note: { type: String, default: null },

    // How sure the model was about this extraction (0–1).
    confidence: { type: Number, default: null },
    model: { type: String, required: true },
  },
  { timestamps: true },
)

export type Expense = InferSchemaType<typeof ExpenseSchema>

export const ExpenseModel: Model<Expense> =
  (mongoose.models.Expense as Model<Expense>) ??
  mongoose.model<Expense>('Expense', ExpenseSchema)
