import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
  /** Icon or text shown inside the box, before the input (for example "+91"). */
  leading?: ReactNode
  /** A small button inside the box, after the input (for example show/hide password). */
  trailing?: ReactNode
}

export function TextField({ label, hint, error, leading, trailing, id, className, ...rest }: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-bold">
        {label}
      </label>
      <div
        className={cn(
          'flex h-13 items-center gap-2 rounded-2xl border bg-white px-4 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100',
          error ? 'border-danger-600' : 'border-line',
        )}
      >
        {leading ? <span className="font-semibold text-ink-muted">{leading}</span> : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-[#8a93a6]"
          {...rest}
        />
        {trailing}
      </div>
      {hint ? (
        <span id={hintId} className="text-[13px] text-ink-muted">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} role="alert" className="text-[13px] font-semibold text-danger-600">
          {error}
        </span>
      ) : null}
    </div>
  )
}
