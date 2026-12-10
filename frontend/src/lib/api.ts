import { z } from 'zod'
import { config } from './config'

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const errorBody = z.object({ error: z.object({ code: z.string(), message: z.string() }) })

/** Typed request to the Hunter's Shield backend. Every response is validated. */
export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = init
  const response = await fetch(new URL(path, config.apiBaseUrl), {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const parsed = errorBody.safeParse(body)
    throw parsed.success
      ? new ApiError(response.status, parsed.data.error.code, parsed.data.error.message)
      : new ApiError(response.status, 'unknown_error', `Request failed (${response.status})`)
  }
  return schema.parse(body)
}

export const healthSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  version: z.string(),
  environment: z.string(),
  providers: z.record(z.string(), z.string()),
})

export type Health = z.infer<typeof healthSchema>

export const getHealth = () => apiRequest('/health', healthSchema)
