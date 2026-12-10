import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cn } from '../../lib/cn'

interface CodeInputProps {
  length?: number
  value: string
  onChange: (value: string) => void
  label: string
  invalid?: boolean
}

/**
 * One box per digit for verification codes. Typing moves to the next box,
 * Backspace moves back, and pasting a whole code fills every box.
 * autocomplete="one-time-code" lets phones offer the code from the SMS or email.
 */
export function CodeInput({ length = 6, value, onChange, label, invalid }: CodeInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()

  const setDigit = (i: number, digit: string) => {
    const next = digits.slice()
    next[i] = digit
    onChange(next.join('').slice(0, length))
  }

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault()
      setDigit(i - 1, '')
      focus(i - 1)
    } else if (e.key === 'ArrowLeft') focus(i - 1)
    else if (e.key === 'ArrowRight') focus(i + 1)
  }

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    e.preventDefault()
    onChange(pasted)
    focus(pasted.length)
  }

  return (
    <div role="group" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`${label} ${i + 1}`}
          aria-invalid={invalid || undefined}
          onPaste={onPaste}
          onKeyDown={(e) => onKeyDown(i, e)}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, '').slice(-1)
            setDigit(i, d)
            if (d) focus(i + 1)
          }}
          className={cn(
            'h-14 w-full min-w-0 rounded-[14px] bg-white text-center text-2xl font-bold text-ink outline-none transition',
            'focus:border-2 focus:border-blue-600 focus:bg-[#f3f5ff]',
            invalid ? 'border-[1.5px] border-danger-600' : digit ? 'border-[1.5px] border-blue-600' : 'border border-[#d3d9e6]',
          )}
        />
      ))}
    </div>
  )
}
