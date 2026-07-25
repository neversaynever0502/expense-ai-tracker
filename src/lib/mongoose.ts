import mongoose, { type Mongoose } from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI

type MongooseCache = {
  conn: Mongoose | null
  promise: Promise<Mongoose> | null
}

// In dev, Next.js hot-reloads modules on every edit. Caching the connection on
// `globalThis` keeps us from opening a new pool on each reload.
const globalWithMongoose = globalThis as typeof globalThis & {
  _mongooseCache?: MongooseCache
}

const cached: MongooseCache = (globalWithMongoose._mongooseCache ??= {
  conn: null,
  promise: null,
})

export async function connectToDatabase(): Promise<Mongoose> {
  if (cached.conn) return cached.conn

  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI in environment (.env.local)')
  }

  cached.promise ??= mongoose
    .connect(MONGODB_URI, { bufferCommands: false })
    .catch((error) => {
      // Reset so the next request can retry instead of reusing a failed promise.
      cached.promise = null
      throw error
    })

  cached.conn = await cached.promise
  return cached.conn
}
