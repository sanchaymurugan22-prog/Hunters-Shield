import { z } from 'zod'

/** Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9 (spaces and +91 allowed). */
export const normaliseMobile = (value: string) => value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '')
export const isMobile = (value: string) => /^[6-9]\d{9}$/.test(normaliseMobile(value))
export const isEmail = (value: string) => z.email().safeParse(value.trim()).success

/** Keys are translation keys, so every message shows in the person's language. */
export const signupSchema = z.object({
  name: z.string().trim().min(2, 'form.error.name'),
  mobile: z.string().refine(isMobile, 'form.error.mobile'),
  email: z.string().refine(isEmail, 'form.error.email'),
  password: z.string().min(8, 'form.error.passwordLength'),
  agree: z.literal(true, 'form.error.agree'),
})

export const loginSchema = z.object({
  id: z.string().refine((v) => isEmail(v) || isMobile(v), 'form.error.emailOrMobile'),
  password: z.string().min(1, 'form.error.passwordRequired'),
})

/** Turns a failed check into { field: translation key } for showing under each box. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0])
    out[field] ??= issue.message
  }
  return out
}
