import OpenAI from 'openai'
import { EXPENSE_CATEGORIES } from '@/models/Expense'

export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? 'gpt-5.4-mini'

let client: OpenAI | null = null

function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('Missing OPENAI_API_KEY in environment (.env.local)')
  }
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  return client
}

export type AnalyzedItem = {
  type: 'expense' | 'income'
  amount: number
  currency: string
  category: (typeof EXPENSE_CATEGORIES)[number]
  description: string
  merchant: string | null
  occurredAt: string | null
  note: string | null
  confidence: number
}

export type AnalysisResult = {
  items: AnalyzedItem[]
  summary: string
}

// Structured Outputs with `strict: true` requires every property to be listed in
// `required`, so optional values are expressed as nullable types instead.
const RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'summary'],
  properties: {
    items: {
      type: 'array',
      description: '文字中提到的每一筆帳，若沒有任何金額則回傳空陣列',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'type',
          'amount',
          'currency',
          'category',
          'description',
          'merchant',
          'occurredAt',
          'note',
          'confidence',
        ],
        properties: {
          type: {
            type: 'string',
            enum: ['expense', 'income'],
            description: '支出為 expense，收入為 income',
          },
          amount: { type: 'number', description: '正數金額' },
          currency: {
            type: 'string',
            description: 'ISO 4217 幣別代碼，未提及時使用 TWD',
          },
          category: { type: 'string', enum: [...EXPENSE_CATEGORIES] },
          description: { type: 'string', description: '簡短說明，例如「午餐 便當」' },
          merchant: {
            type: ['string', 'null'],
            description: '店家或對象名稱，未提及則為 null',
          },
          occurredAt: {
            type: ['string', 'null'],
            description: 'ISO 8601 日期時間，文字未提及日期則為 null',
          },
          note: { type: ['string', 'null'], description: '其他補充，沒有則為 null' },
          confidence: {
            type: 'number',
            description: '對這筆解析結果的信心程度，介於 0 到 1',
          },
        },
      },
    },
    summary: {
      type: 'string',
      description: '用一句繁體中文說明這次解析的內容',
    },
  },
} as const

const INSTRUCTIONS = `你是一個記帳助理，負責把使用者用自然語言描述的花費或收入，解析成結構化資料。

規則：
- 一段文字可能包含多筆帳，請逐筆拆開。
- amount 一律為正數，用 type 區分支出（expense）與收入（income）。
- 金額若使用「一百二」「兩千」等中文數字，請換算成阿拉伯數字。
- 未特別說明幣別時，currency 使用 TWD。
- category 只能從允許的清單中挑選，無法判斷時用「其他」。
- occurredAt 請輸出帶時區偏移的 ISO 8601（例如 2026-07-26T12:30:00+08:00）。文字提到「昨天」「上週五」等相對日期時要換算成實際日期；完全沒提到時間點則填 null。
- 若文字完全沒有可記帳的內容，items 回傳空陣列，並在 summary 說明原因。`

/**
 * The model needs the user's *local* wall-clock time, otherwise "今天" lands on
 * the wrong day for anyone whose offset crosses UTC midnight.
 */
function localNow(timeZone: string): string {
  try {
    const now = new Date()
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '00'

    const zoneName = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(now)
      .find((part) => part.type === 'timeZoneName')?.value
    const offset = zoneName?.replace('GMT', '') || '+00:00'

    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}${offset}`
  } catch {
    return new Date().toISOString()
  }
}

export async function analyzeExpenseText(
  text: string,
  timeZone = 'UTC',
): Promise<AnalysisResult> {
  const response = await getClient().responses.create({
    model: OPENAI_MODEL,
    instructions: INSTRUCTIONS,
    input: [
      {
        role: 'user',
        content: `使用者所在時區為 ${timeZone}，當地時間是 ${localNow(timeZone)}。請解析以下記帳文字：\n\n${text}`,
      },
    ],
    reasoning: { effort: 'low' },
    text: {
      format: {
        type: 'json_schema',
        name: 'expense_analysis',
        strict: true,
        schema: RESULT_SCHEMA as unknown as Record<string, unknown>,
      },
    },
  })

  const output = response.output_text
  if (!output) {
    throw new Error('OpenAI returned an empty response')
  }

  return JSON.parse(output) as AnalysisResult
}
